// Aplicacion Express (CommonJS).
"use strict";

const path = require("node:path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const config = require("./config");
const logger = require("./utils/logger");
const store = require("./db/store");
const sanitizar = require("./utils/sanitizar");
const metrics = require("./observability/metrics");
const { requestId, limitePeticiones, errorHandler, noEncontradoApi } = require("./api_gateway/src/middlewares");

const v1 = require("./api_gateway/src/routes/v1");
const publicas = require("./api_gateway/src/routes/public.routes");
const auth = require("./api_gateway/src/routes/auth.routes");
const admin = require("./api_gateway/src/routes/admin.routes");
const staff = require("./api_gateway/src/routes/staff.routes");
const portal = require("./api_gateway/src/routes/portal.routes");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", config.trustProxy);
app.set("json escape", true);

function origenPermitido(origin) {
  if (!origin) return true; // peticiones servidor-a-servidor / webhooks
  if (config.corsOrigenes.length) return config.corsOrigenes.includes(origin);
  return !config.esProduccion;
}

// Cabeceras de seguridad. CSP se desactiva porque el sitio usa estilos/scripts inline.
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));

// CSP compatible con el sitio (scripts/estilos inline) y headers adicionales.
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; style-src-attr 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' ws: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self' https://wa.me;");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  next();
});

// HTTPS obligatorio en produccion (detras de proxy se acepta X-Forwarded-Proto).
if (config.esProduccion) {
  app.use((req, res, next) => {
    if (req.path === "/api/v1/health" || req.path === "/metrics") return next();
    const proto = String(req.get("x-forwarded-proto") || "").split(",")[0].trim();
    if (req.secure || proto === "https") return next();
    if (req.method === "GET" || req.method === "HEAD") {
      return res.redirect(308, "https://" + req.headers.host + req.originalUrl);
    }
    return res.status(403).json({ error: { code: "https_requerido", message: "HTTPS es obligatorio." } });
  });
}

// CSRF / origen: toda escritura desde navegador debe venir de un origen permitido.
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !origenPermitido(req.get("origin"))) {
    return res.status(403).json({ error: { code: "origen_no_permitido", message: "Origen no permitido." } });
  }
  next();
});

app.use(requestId);
app.use(metrics.middleware);
app.use(cors({ origin: config.corsOrigenes.length ? config.corsOrigenes : false, credentials: true }));
app.use(express.json({
  limit: config.jsonLimit,
  verify: (req, res, buf) => {
    if (buf && buf.length) req.rawBody = buf.toString("utf8");
  }
}));
app.use(express.urlencoded({ extended: false, limit: config.jsonLimit }));

// Limpieza defensiva de texto libre en todos los cuerpos JSON.
const CAMPOS_CRUDOS = new Set(["password", "pin", "refresh", "access", "token", "dataUrl", "comprobante", "_hp", "rawBody"]);
function limpiarCuerpo(valor, clave) {
  if (Array.isArray(valor)) return valor.map((v) => limpiarCuerpo(v, clave));
  if (valor && typeof valor === "object") {
    Object.keys(valor).forEach((k) => { valor[k] = limpiarCuerpo(valor[k], k); });
    return valor;
  }
  if (typeof valor === "string" && !CAMPOS_CRUDOS.has(clave)) return sanitizar.texto(valor, 10000);
  return valor;
}
app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") limpiarCuerpo(req.body, "");
  next();
});



// Cabeceras de seguridad basicas (sin dependencias extra).
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});

app.use((req, res, next) => {
  if (req.path.startsWith("/api/") && req.path !== "/api/v1/health") {
    const inicio = Date.now();
    res.on("finish", () => {
      if (res.statusCode >= 400) {
        logger.warn(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - inicio}ms)`);
      }
    });
  }
  next();
});

// Inicializa la persistencia una sola vez (JSON o PostgreSQL) antes de la API.
let initStore = null;
app.use(async (req, res, next) => {
  if (!req.path.startsWith("/api/")) return next();
  try {
    if (!initStore || !store.estado().inicializado) initStore = store.inicializar();
    await initStore;
  } catch (e) {
    logger.error("No se pudo inicializar la persistencia", e.message);
  }
  next();
});

// Metricas para Prometheus (red interna).
app.get("/metrics", (req, res) => {
  if (config.metricsToken) {
    const enviado = req.get("x-metrics-token") || (String(req.get("authorization") || "").startsWith("Bearer ") ? String(req.get("authorization")).slice(7) : "");
    if (enviado !== config.metricsToken) return res.status(401).end();
  } else if (config.esProduccion) {
    return res.status(404).end();
  }
  res.type("text/plain; version=0.0.4").send(metrics.render());
});

// --- API ---
app.use("/api/v1/tienda", limitePeticiones());
app.use("/api/v1/facturacion", limitePeticiones());
app.use("/api/v1/ia", limitePeticiones());
app.use("/api/portal", limitePeticiones({ max: config.limites.authMax, ventanaMs: config.limites.ventanaMs }));
app.use("/api/public", limitePeticiones());
app.use("/api/v1", v1);
app.use("/api/portal", portal);
app.use("/api/public", publicas);
app.use("/api/auth", auth);
app.use("/api/admin", admin);
app.use("/api/staff", staff);

app.all("/api/*", noEncontradoApi);

// --- Frontend estatico (apps/web) ---
const WEB = path.resolve(__dirname, "..", "..", "apps", "web");
const opciones = { extensions: ["html"], index: "index.html", maxAge: 0 };
app.use("/site", express.static(path.join(WEB, "public", "site"), opciones));
app.use("/tienda", express.static(path.join(WEB, "public", "tienda"), opciones));
app.use("/portales", express.static(path.join(WEB, "public", "portales"), opciones));
app.use("/mobile", express.static(path.join(WEB, "public", "mobile"), opciones));
app.use("/assets", express.static(path.join(WEB, "public", "assets"), opciones));
app.use("/panel", express.static(path.join(WEB, "panel"), opciones));
app.use("/static", express.static(path.join(WEB, "static"), opciones));
app.use("/public", express.static(path.join(WEB, "public"), opciones));

// Solo se exponen las entradas publicas; nunca README/package.json/Dockerfile.
app.get("/login.html", (req, res) => res.sendFile(path.join(WEB, "login.html")));
app.get("/404.html", (req, res) => res.sendFile(path.join(WEB, "404.html")));
app.get("/index.html", (req, res) => res.redirect("/site/"));

app.get("/", (req, res) => res.redirect("/site/"));

app.use((err, req, res, next) => errorHandler(err, req, res, next));

module.exports = app;

