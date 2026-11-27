// Controlador de login de portales.
"use strict";

const config = require("../../../config");
const portalAuth = require("../../../modules/equipo/portalAuth");
const loginIntentos = require("../../../security/loginIntentos");
const { error } = require("../../../utils/respuestas");

function opcionesCookie() {
  return {
    httpOnly: true,
    secure: Boolean(config.cookie.secure || config.esProduccion),
    sameSite: "strict",
    path: "/api",
    maxAge: config.portal.ttlSeg * 1000
  };
}

exports.login = async (req, res, next) => {
  try {
    const rol = String((req.body && req.body.rol) || "");
    const clave = "portal:" + rol;
    const bloqueo = await loginIntentos.estado(clave);
    if (bloqueo.bloqueado) return error(res, 401, "cuenta_bloqueada", "Demasiados intentos. Espera " + bloqueo.restante + " segundos.");
    const r = portalAuth.login(req.body || {});
    if (!r.ok) {
      if (r.code !== "cuenta_bloqueada") await loginIntentos.fallo(clave);
      return error(res, 401, r.code, r.message);
    }
    await loginIntentos.exito(clave);
    res.cookie(config.portal.cookie, r.token, opcionesCookie());
    res.json({ ok: true, rol: r.rol });
  } catch (e) { next(e); }
};

function leerCookie(req, nombre) {
  const crudo = req.get("cookie") || "";
  const parte = crudo.split(";").map((s) => s.trim()).find((s) => s.startsWith(nombre + "="));
  return parte ? decodeURIComponent(parte.slice(nombre.length + 1)) : "";
}

exports.logout = (req, res) => {
  const autorizacion = req.get("authorization") || "";
  const token = autorizacion.startsWith("Bearer ") ? autorizacion.slice(7) : leerCookie(req, config.portal.cookie);
  portalAuth.salir(token);
  res.clearCookie(config.portal.cookie, { path: "/api" });
  res.json({ ok: true });
};

exports.me = (req, res) => res.json({ ok: true, portal: req.portal });
