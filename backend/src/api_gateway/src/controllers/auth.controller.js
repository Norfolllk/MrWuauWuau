// Controlador de autenticacion (CommonJS). Respuestas planas.
"use strict";

const config = require("../../../config");
const auth = require("../../../modules/equipo/auth");
const loginIntentos = require("../../../security/loginIntentos");
const { error } = require("../../../utils/respuestas");

function leerCookie(req, nombre) {
  const crudo = req.get("cookie") || "";
  const parte = crudo
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(nombre + "="));
  return parte ? decodeURIComponent(parte.slice(nombre.length + 1)) : "";
}

function opcionesCookie() {
  return {
    httpOnly: true,
    secure: Boolean(config.cookie.secure || config.esProduccion),
    sameSite: config.cookie.sameSite,
    path: "/api/auth",
    maxAge: config.cookie.maxAgeMs
  };
}

function guardarRefresh(res, refresh) {
  if (refresh) res.cookie(config.cookie.nombre, refresh, opcionesCookie());
}

exports.admin = async (req, res, next) => {
  try {
    const clave = "admin:" + String((req.body && req.body.usuario) || "");
    const bloqueo = await loginIntentos.estado(clave);
    if (bloqueo.bloqueado) return error(res, 401, "cuenta_bloqueada", "Demasiados intentos. Espera " + bloqueo.restante + " segundos.");
    const r = auth.loginAdmin(req.body || {});
    if (!r.ok) {
      if (r.code !== "cuenta_bloqueada") await loginIntentos.fallo(clave);
      return error(res, 401, r.code, r.message);
    }
    await loginIntentos.exito(clave);
    guardarRefresh(res, r.refresh);
    res.json(r);
  } catch (e) { next(e); }
};

exports.staff = async (req, res, next) => {
  try {
    const clave = "staff:" + String((req.body && req.body.nombre) || "");
    const bloqueo = await loginIntentos.estado(clave);
    if (bloqueo.bloqueado) return error(res, 401, "cuenta_bloqueada", "Demasiados intentos. Espera " + bloqueo.restante + " segundos.");
    const r = auth.loginStaff(req.body || {});
    if (!r.ok) {
      if (r.code !== "cuenta_bloqueada") await loginIntentos.fallo(clave);
      return error(res, 401, r.code, r.message);
    }
    await loginIntentos.exito(clave);
    guardarRefresh(res, r.refresh);
    res.json(r);
  } catch (e) { next(e); }
};

exports.refrescar = (req, res) => {
  const enviado = (req.body && req.body.refresh) || leerCookie(req, config.cookie.nombre);
  const r = auth.refrescar(enviado);
  if (!r.ok) return error(res, 401, "refresh_invalido", "La sesion expiro. Vuelve a entrar.");
  guardarRefresh(res, r.refresh);
  res.json(r);
};

exports.salir = (req, res) => {
  const enviado = (req.body && req.body.refresh) || leerCookie(req, config.cookie.nombre);
  auth.salir(enviado);
  res.clearCookie(config.cookie.nombre, { path: "/api/auth" });
  res.json({ ok: true });
};

exports.yo = (req, res) => {
  res.json({ usuario: req.usuario });
};
