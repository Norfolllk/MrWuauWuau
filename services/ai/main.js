// Servicio de IA (CommonJS, sin dependencias externas).
// Endpoints: GET /health, POST /prediccion, POST /recomendacion, POST /procesamiento.
"use strict";

const http = require("node:http");

const PUERTO = Number(process.env.PORT || 8000);
const API_KEY = process.env.AI_API_KEY || "";
const ORIGENES = String(process.env.AI_CORS_ORIGINS || "*").split(",").map((s) => s.trim());

function json(res, status, cuerpo) {
  const texto = JSON.stringify(cuerpo);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": ORIGENES.includes("*") ? "*" : ORIGENES[0],
    "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET, POST, OPTIONS"
  });
  res.end(texto);
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let datos = "";
    req.on("data", (c) => {
      datos += c;
      if (datos.length > 2 * 1024 * 1024) reject(new Error("Cuerpo demasiado grande"));
    });
    req.on("end", () => {
      try {
        resolve(datos ? JSON.parse(datos) : {});
      } catch (e) {
        reject(new Error("JSON invalido"));
      }
    });
    req.on("error", reject);
  });
}

// Prediccion simple por media movil sobre una serie de ventas.
function predecirDemanda({ serie = [], dias = 7 } = {}) {
  const valores = serie.map(Number).filter((n) => Number.isFinite(n));
  if (!valores.length) return { ok: false, motivo: "serie_vacia", proyeccion: [] };
  const ventana = valores.slice(-7);
  const media = ventana.reduce((s, v) => s + v, 0) / ventana.length;
  const tendencia = ventana.length > 1 ? (ventana[ventana.length - 1] - ventana[0]) / ventana.length : 0;
  const proyeccion = Array.from({ length: Math.min(30, Math.max(1, dias)) }, (_, i) => Math.max(0, Math.round((media + tendencia * (i + 1)) * 100) / 100));
  return { ok: true, media: Math.round(media * 100) / 100, tendencia: Math.round(tendencia * 100) / 100, proyeccion };
}

// Recomendacion por afinidad de categoria y picor.
function recomendar({ productos = [], historial = [], limite = 3 } = {}) {
  const pedidos = new Set(historial.map((h) => String(h.producto_id || h.id)));
  const porCategoria = new Map();
  historial.forEach((h) => {
    const cat = h.categoria || "otros";
    porCategoria.set(cat, (porCategoria.get(cat) || 0) + 1);
  });
  const puntuados = productos
    .filter((p) => !pedidos.has(String(p.id)))
    .map((p) => {
      const afinidad = porCategoria.get(p.categoria) || 0;
      const favorito = (p.tags || []).includes("favorito") ? 1 : 0;
      return { ...p, score: afinidad * 2 + favorito };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(10, Math.max(1, limite)));
  return { ok: true, recomendaciones: puntuados.map((p) => ({ id: p.id, nombre: p.nombre, score: p.score })) };
}

// Procesamiento simple de texto para el endpoint /procesamiento.
function procesarTexto(texto) {
  const tokens = String(texto || "").split(/\s+/).filter(Boolean);
  return { ok: true, tokens: tokens.length, categorias: ["texto"] };
}

const servidor = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return json(res, 204, {});

  if (API_KEY) {
    const auth = req.headers.authorization || "";
    if (auth !== "Bearer " + API_KEY) return json(res, 401, { error: "sin_autorizacion" });
  }

  if (req.method === "GET" && req.url === "/health") {
    return json(res, 200, { status: "ok", servicio: "golosinas-ai", uptime_s: Math.round(process.uptime()) });
  }

  if (req.method === "POST") {
    try {
      const cuerpo = await leerCuerpo(req);
      if (req.url === "/prediccion") return json(res, 200, predecirDemanda(cuerpo));
      if (req.url === "/recomendacion") return json(res, 200, recomendar(cuerpo));
      if (req.url === "/procesamiento") {
        return json(res, 200, procesarTexto(cuerpo.texto));
      }
    } catch (e) {
      return json(res, 422, { error: "solicitud_invalida", detalle: e.message });
    }
  }

  json(res, 404, { error: "no_encontrado" });
});

if (require.main === module) {
  servidor.listen(PUERTO, () => {
    console.log("Servicio IA en http://localhost:" + PUERTO);
  });
}

module.exports = { predecirDemanda, recomendar, procesarTexto, servidor, PUERTO };
