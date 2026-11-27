// Middlewares del API (CommonJS).
"use strict";

const crypto = require("node:crypto");
const config = require("../../../config");
const auth = require("../../../modules/equipo/auth");
const portalAuth = require("../../../modules/equipo/portalAuth");
const rateLimitStore = require("../../../security/rateLimitStore");
const { error } = require("../../../utils/respuestas");

// Identificador de peticion para trazabilidad.
function requestId(req, res, next) {
  const id = req.get("x-request-id") || crypto.randomBytes(8).toString("hex");
  res.locals.requestId = id;
  res.setHeader("x-request-id", id);
  next();
}

// Rate limit compartido (PostgreSQL o memoria) por IP + ruta base.
function limitePeticiones({ max = config.limites.max, ventanaMs = config.limites.ventanaMs } = {}) {
  return async function (req, res, next) {
    try {
      const clave = (req.ip || "local") + ":" + req.baseUrl;
      const cuenta = await rateLimitStore.hit(clave, ventanaMs);
      res.setHeader("x-ratelimit-limit", max);
      res.setHeader("x-ratelimit-remaining", Math.max(0, max - cuenta));
      if (cuenta > max) {
        return error(res, 429, "limite_excedido", "Demasiadas peticiones. Espera un momento.");
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}

// Exige un Bearer valido.
function requiereSesion(req, res, next) {
  const cabecera = req.get("authorization") || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null;
  if (!token) return error(res, 401, "sin_sesion", "Sesion requerida.");
  const datos = auth.verificar(token);
  if (!datos || datos.scope === "portal") return error(res, 401, "token_invalido", "La sesion expiro. Vuelve a entrar.");
  req.usuario = datos;
  next();
}

// Lee una cookie sin dependencias externas.
function leerCookie(req, nombre) {
  const crudo = req.get("cookie") || "";
  const parte = crudo.split(";").map((s) => s.trim()).find((s) => s.startsWith(nombre + "="));
  return parte ? decodeURIComponent(parte.slice(nombre.length + 1)) : "";
}

// Exige sesion de portal (cookie HttpOnly o Bearer).
function requierePortal(req, res, next) {
  const autorizacion = req.get("authorization") || "";
  const bearer = autorizacion.startsWith("Bearer ") ? autorizacion.slice(7) : "";
  const token = bearer || leerCookie(req, config.portal.cookie);
  const datos = portalAuth.verificar(token);
  if (!datos) return error(res, 401, "sin_sesion_portal", "Sesion de portal requerida.");
  req.portal = datos;
  next();
}

// Exige que el portal autenticado corresponda al rol de la ruta.
function requierePortalRol(req, res, next) {
  if (!req.portal || String(req.portal.rol) !== String(req.params.rol)) {
    return error(res, 403, "sin_permiso", "No tienes acceso a este portal.");
  }
  next();
}

// Exige un rol concreto.
function requiereRol(...roles) {
  return function (req, res, next) {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return error(res, 403, "sin_permiso", "No tienes permiso para esta accion.");
    }
    next();
  };
}

// Exige rol staff o admin.
function requiereStaff(req, res, next) {
  if (!req.usuario || !["staff", "admin"].includes(req.usuario.rol)) {
    return error(res, 403, "sin_permiso", "Solo el staff puede realizar esta accion.");
  }
  next();
}

// Comparacion en tiempo constante para tokens.
function igualSeguro(a, b) {
  const ba = Buffer.from(String(a == null ? "" : a));
  const bb = Buffer.from(String(b == null ? "" : b));
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

// Protege los endpoints /api/v1/tienda/admin y /tienda/pos con x-admin-token.
// Con ADMIN_TOKEN definido se exige coincidencia exacta. Sin el, solo en modo
// demo (desarrollo) se acepta un token no vacio; en produccion se rechaza.
function requiereAdminToken(req, res, next) {
  // Un administrador con JWT valido tambien puede operar el panel de la tienda.
  const autorizacion = req.get("authorization") || "";
  if (autorizacion.startsWith("Bearer ")) {
    const datos = auth.verificar(autorizacion.slice(7));
    if (datos && datos.rol === "admin") return next();
  }

  const enviado = req.get("x-admin-token") || "";
  if (config.adminToken) {
    if (enviado && igualSeguro(enviado, config.adminToken)) return next();
    return error(res, 401, "sin_sesion", "Token de administracion invalido.");
  }
  if (!config.esProduccion && config.auth.demo && enviado) return next();
  return error(
    res,
    config.esProduccion ? 401 : 503,
    "admin_no_configurado",
    "Define ADMIN_TOKEN en backend/.env para habilitar el panel."
  );
}

// Registra en actividad las escrituras (auditoria ligera).
function auditoria(portal) {
  return function (req, res, next) {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const original = res.json.bind(res);
    res.json = (cuerpo) => {
      if (res.statusCode < 400) {
        try {
          const store = require("../../../db/store");
          store.registrarActividad(portal, req.method + " " + (req.originalUrl || req.url));
        } catch (e) { /* noop */ }
      }
      return original(cuerpo);
    };
    next();
  };
}

// Frena bots simples: campo trampa visible solo para automatizaciones y
// formularios enviados demasiado rapido (si el cliente envia _t).
function botGuard(req, res, next) {
  const b = req.body || {};
  if (b._hp) return error(res, 400, "bot_detectado", "Solicitud rechazada.");
  const t = Number(b._t);
  if (Number.isFinite(t) && t > 0 && Date.now() - t < 1200) {
    return error(res, 400, "bot_detectado", "Solicitud rechazada.");
  }
  next();
}

// Manejo central de errores.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  const code = err.code || (status >= 500 ? "error_interno" : "solicitud_invalida");
  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error("[error]", err);
  }
  return error(res, status, code, status >= 500 ? "Tuvimos un problema de nuestro lado." : err.message);
}

// 404 de API.
function noEncontradoApi(req, res) {
  return error(res, 404, "no_encontrado", "Ruta no encontrada: " + req.originalUrl);
}

module.exports = { requestId, limitePeticiones, requiereSesion, requiereRol, requiereStaff, requiereAdminToken, requierePortal, requierePortalRol, auditoria, botGuard, errorHandler, noEncontradoApi };
