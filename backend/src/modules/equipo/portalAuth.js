// Autenticacion de portales (demo) con cookie HttpOnly.
"use strict";

const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const config = require("../../config");
const store = require("../../db/store");

const ROLES = new Set([
  "titular", "operaciones", "calidad", "marketing", "produccion",
  "proveedor", "afiliado", "colaborador", "cliente"
]);

function registrar(texto) {
  try { store.registrarActividad("seguridad", String(texto || "").slice(0, 200)); } catch (e) {}
}

function igual(a, b) {
  const ba = Buffer.from(String(a == null ? "" : a));
  const bb = Buffer.from(String(b == null ? "" : b));
  if (!ba.length || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const intentosFallidos = new Map();

function claveIntento(email, rol) {
  return String(rol) + ":" + String(email || "").trim().toLowerCase();
}

function bloqueoRestante(clave) {
  const registro = intentosFallidos.get(clave);
  if (!registro) return 0;
  if (registro.hasta && registro.hasta > Date.now()) return Math.ceil((registro.hasta - Date.now()) / 1000);
  if (registro.hasta && registro.hasta <= Date.now()) intentosFallidos.delete(clave);
  return 0;
}

function registrarFallo(clave) {
  const registro = intentosFallidos.get(clave) || { n: 0, hasta: 0 };
  registro.n += 1;
  if (registro.n >= MAX_INTENTOS) {
    registro.hasta = Date.now() + BLOQUEO_MS;
    registro.n = 0;
  }
  intentosFallidos.set(clave, registro);
}

function login({ email, password, rol } = {}) {
  if (!email || !password || !rol) {
    return { ok: false, code: "credenciales_incompletas", message: "Correo, contrasena y rol son obligatorios." };
  }
  if (!ROLES.has(String(rol))) {
    return { ok: false, code: "rol_invalido", message: "Portal no valido." };
  }
  const clave = claveIntento(email, rol);
  const restante = bloqueoRestante(clave);
  if (restante) {
    registrar("Login portal en cuenta bloqueada: " + rol);
    return { ok: false, code: "cuenta_bloqueada", message: "Demasiados intentos. Espera " + restante + " segundos." };
  }
  const emailOk = igual(String(email).trim().toLowerCase(), String(config.portal.email).toLowerCase());
  const passwordOk = igual(password, config.portal.password);
  if (!emailOk || !passwordOk) {
    registrarFallo(clave);
    registrar("Login portal fallido: " + rol);
    return { ok: false, code: "credenciales_invalidas", message: "Credenciales incorrectas." };
  }
  intentosFallidos.delete(clave);
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { portal: true, scope: "portal", rol: String(rol), jti },
    config.jwt.secreto,
    { expiresIn: config.portal.ttlSeg }
  );
  const d = store.cargar();
  d.portalSesiones = (Array.isArray(d.portalSesiones) ? d.portalSesiones : []).filter((s) => s.expira > Date.now());
  d.portalSesiones.push({ jti, rol: String(rol), creado: new Date().toISOString(), expira: Date.now() + config.portal.ttlSeg * 1000 });
  store.guardar();
  registrar("Login portal correcto: " + rol);
  return { ok: true, token, rol: String(rol) };
}

function verificar(token) {
  if (!token) return null;
  try {
    const datos = jwt.verify(token, config.jwt.secreto);
    if (!datos || datos.scope !== "portal" || datos.portal !== true) return null;
    if (!ROLES.has(String(datos.rol)) || !datos.jti) return null;
    const d = store.cargar();
    const s = (Array.isArray(d.portalSesiones) ? d.portalSesiones : []).find((x) => x.jti === datos.jti && x.expira > Date.now());
    if (!s) return null;
    return datos;
  } catch (e) {
    return null;
  }
}

function salir(token) {
  if (!token) return false;
  try {
    const datos = jwt.verify(token, config.jwt.secreto);
    if (!datos || datos.scope !== "portal" || !datos.jti) return false;
    const d = store.cargar();
    d.portalSesiones = (Array.isArray(d.portalSesiones) ? d.portalSesiones : []).filter((x) => x.jti !== datos.jti);
    store.guardar();
    return true;
  } catch (e) { return false; }
}

module.exports = { login, verificar, salir, ROLES };
