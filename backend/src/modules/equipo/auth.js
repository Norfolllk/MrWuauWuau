// Autenticacion de administracion y staff (CommonJS).
"use strict";

const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../../config");
const store = require("../../db/store");

function firmar(usuario) {
  return jwt.sign(
    { sub: usuario.id, rol: usuario.rol, nombre: usuario.nombre, ver: Number(usuario.sesionVersion || 1) },
    config.jwt.secreto,
    { expiresIn: config.jwt.expira }
  );
}

function registrarSeguridad(texto) {
  try {
    store.registrarActividad("seguridad", String(texto || "").slice(0, 200));
  } catch (e) {
    /* la auditoria no debe romper el login */
  }
}

function nueviRefresh(usuario) {
  const d = store.cargar();
  if (!Array.isArray(d.refreshTokens)) d.refreshTokens = [];
  const token = crypto.randomBytes(32).toString("hex");
  d.refreshTokens.push({ token, usuarioId: usuario.id, rol: usuario.rol, creado: new Date().toISOString(), expira: Date.now() + 30 * 24 * 3600 * 1000 });
  // Limpieza de tokens vencidos.
  d.refreshTokens = d.refreshTokens.filter((t) => t.expira > Date.now());
  store.guardar();
  return token;
}

function sesion(usuario) {
  return {
    access: firmar(usuario),
    refresh: nueviRefresh(usuario),
    usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }
  };
}

function buscarAdmin(usuario) {
  const d = store.cargar();
  return d.usuarios.find((u) => u.rol === "admin" && (String(u.usuario) === String(usuario) || String(u.id) === String(usuario) || u.nombre === usuario)) || null;
}

// Bloqueo de fuerza bruta en memoria (5 intentos, 15 minutos por usuario).
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const intentosFallidos = new Map();

function claveIntento(valor) {
  return String(valor || "").trim().toLowerCase();
}

function bloqueoRestante(valor) {
  const clave = claveIntento(valor);
  const registro = intentosFallidos.get(clave);
  if (!registro) return 0;
  if (registro.hasta && registro.hasta > Date.now()) return Math.ceil((registro.hasta - Date.now()) / 1000);
  if (registro.hasta && registro.hasta <= Date.now()) intentosFallidos.delete(clave);
  return 0;
}

function registrarFallo(valor) {
  const clave = claveIntento(valor);
  const registro = intentosFallidos.get(clave) || { n: 0, hasta: 0 };
  registro.n += 1;
  if (registro.n >= MAX_INTENTOS) {
    registro.hasta = Date.now() + BLOQUEO_MS;
    registro.n = 0;
  }
  intentosFallidos.set(clave, registro);
}

function limpiarIntentos(valor) {
  intentosFallidos.delete(claveIntento(valor));
}

function loginAdmin({ usuario, password } = {}) {
  if (!usuario || !password) return { ok: false, code: "credenciales_incompletas", message: "Usuario y contrasena son obligatorios." };
  const restante = bloqueoRestante(usuario);
  if (restante) {
    registrarSeguridad("Intento en cuenta bloqueada: " + usuario);
    return { ok: false, code: "cuenta_bloqueada", message: "Demasiados intentos. Espera " + restante + " segundos." };
  }

  const u = buscarAdmin(usuario);
  if (u && u.activo === false) return { ok: false, code: "cuenta_inactiva", message: "La cuenta esta desactivada." };

  if (config.auth.demo && String(usuario) === config.auth.adminUsuario && String(password) === config.auth.adminPassword) {
    const demo = u || { id: "u-admin", nombre: config.auth.adminNombre, rol: "admin", activo: true };
    limpiarIntentos(usuario);
    registrarSeguridad("Login admin demo: " + usuario);
    return { ok: true, ...sesion(demo) };
  }
  if (!u) {
    registrarFallo(usuario);
    registrarSeguridad("Login admin fallido: " + usuario);
    return { ok: false, code: "credenciales_invalidas", message: "Usuario o contrasena incorrectos." };
  }
  if (u.password_hash && bcrypt.compareSync(String(password), u.password_hash)) {
    limpiarIntentos(usuario);
    registrarSeguridad("Login admin correcto: " + usuario);
    return { ok: true, ...sesion(u) };
  }
  registrarFallo(usuario);
  registrarSeguridad("Login admin fallido: " + usuario);
  return { ok: false, code: "credenciales_invalidas", message: "Usuario o contrasena incorrectos." };
}

function loginStaff({ nombre, pin } = {}) {
  if (!nombre || !pin) return { ok: false, code: "credenciales_incompletas", message: "Nombre y PIN son obligatorios." };
  const restante = bloqueoRestante(nombre);
  if (restante) {
    registrarSeguridad("Intento staff en cuenta bloqueada: " + nombre);
    return { ok: false, code: "cuenta_bloqueada", message: "Demasiados intentos. Espera " + restante + " segundos." };
  }

  const d = store.cargar();
  const u = d.usuarios.find((x) => x.rol === "staff" && String(x.nombre).toLowerCase() === String(nombre).toLowerCase());
  if (!u) {
    registrarFallo(nombre);
    registrarSeguridad("Login staff fallido: " + nombre);
    return { ok: false, code: "credenciales_invalidas", message: "Nombre o PIN incorrectos." };
  }
  if (u.activo === false) return { ok: false, code: "cuenta_inactiva", message: "La cuenta esta desactivada." };
  if (u.pin && config.esProduccion) {
    registrarSeguridad("PIN sin hash rechazado en produccion: " + nombre);
    return { ok: false, code: "credenciales_invalidas", message: "Nombre o PIN incorrectos." };
  }
  const coincide = u.pin ? String(u.pin) === String(pin) : u.pin_hash ? bcrypt.compareSync(String(pin), u.pin_hash) : false;
  if (!coincide) {
    registrarFallo(nombre);
    registrarSeguridad("Login staff fallido: " + nombre);
    return { ok: false, code: "credenciales_invalidas", message: "Nombre o PIN incorrectos." };
  }
  limpiarIntentos(nombre);
  registrarSeguridad("Login staff correcto: " + nombre);
  return { ok: true, ...sesion(u) };
}

function refrescar(token) {
  const d = store.cargar();
  if (!d.refreshTokens) return { ok: false };
  const i = d.refreshTokens.findIndex((t) => t.token === token && t.expira > Date.now());
  if (i === -1) return { ok: false };
  const registro = d.refreshTokens[i];
  const usuario = d.usuarios.find((u) => u.id === registro.usuarioId);
  if (!usuario || usuario.activo === false) return { ok: false };
  d.refreshTokens.splice(i, 1);
  return { ok: true, ...sesion(usuario) };
}

function salir(token) {
  const d = store.cargar();
  if (Array.isArray(d.refreshTokens)) {
    d.refreshTokens = d.refreshTokens.filter((t) => t.token !== token);
    store.guardar();
  }
  return { ok: true };
}

function verificar(access) {
  try {
    const datos = jwt.verify(access, config.jwt.secreto);
    const d = store.cargar();
    const u = d.usuarios.find((x) => String(x.id) === String(datos.sub));
    if (u) {
      if (u.activo === false || u.bloqueado === true) return null;
      if (Number(datos.ver || 1) !== Number(u.sesionVersion || 1)) return null;
    }
    return datos;
  } catch (e) {
    return null;
  }
}

function revocarSesiones(usuarioId) {
  const d = store.cargar();
  const u = d.usuarios.find((x) => String(x.id) === String(usuarioId));
  if (!u) return { ok: false, code: "no_encontrado", message: "Usuario no encontrado." };
  u.sesionVersion = Number(u.sesionVersion || 1) + 1;
  u.bloqueado = false;
  d.refreshTokens = (d.refreshTokens || []).filter((t) => String(t.usuarioId) !== String(usuarioId));
  store.registrarActividad("seguridad", "Sesiones revocadas para " + u.nombre);
  store.guardar();
  return { ok: true, usuario: { id: u.id, nombre: u.nombre, sesionVersion: u.sesionVersion } };
}

function crearUsuario({ nombre, pin, usuario, password, rol = "staff" }) {
  const d = store.cargar();
  if (!nombre) return { ok: false, code: "nombre_invalido", message: "El nombre es obligatorio." };
  if (password && String(password).length < 10) {
    return { ok: false, code: "password_debil", message: "La contrasena debe tener al menos 10 caracteres." };
  }
  if (pin && !/^\d{4,6}$/.test(String(pin))) {
    return { ok: false, code: "pin_invalido", message: "El PIN debe tener entre 4 y 6 digitos." };
  }
  const n = {
    id: store.nuevoId("u"),
    nombre: String(nombre).trim(),
    usuario: usuario ? String(usuario).trim() : null,
    rol,
    activo: true,
    bloqueado: false,
    sesionVersion: 1,
    pin: null,
    pin_hash: pin ? bcrypt.hashSync(String(pin), config.auth.bcryptRounds) : null,
    password_hash: password ? bcrypt.hashSync(String(password), config.auth.bcryptRounds) : null,
    creado: new Date().toISOString()
  };
  d.usuarios.push(n);
  if (rol === "staff") d.turnos[n.id] = { abierto: false, abierto_en: null, cerrado_en: null };
  store.guardar();
  return { ok: true, usuario: { id: n.id, nombre: n.nombre, rol: n.rol, activo: n.activo } };
}

module.exports = { sesion, loginAdmin, loginStaff, refrescar, salir, verificar, revocarSesiones, crearUsuario };
