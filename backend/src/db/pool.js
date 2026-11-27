// Pool PostgreSQL (CommonJS). Carga perezosa: si USE_MEMORY=true no se conecta.
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const config = require("../config");
const logger = require("../utils/logger");

let pool = null;
let ownerPool = null;
let pg = null;

function disponible() {
  return !config.db.memoria;
}

function opcionesSsl() {
  if (!config.db.ssl) return undefined;
  let ca;
  if (config.db.sslCa) {
    ca = config.db.sslCa.includes("BEGIN CERTIFICATE")
      ? config.db.sslCa
      : fs.readFileSync(path.resolve(config.raiz, config.db.sslCa), "utf8");
  }
  // Verifica siempre el certificado del servidor y el hostname (nunca rejectUnauthorized:false).
  return {
    rejectUnauthorized: true,
    servername: config.db.sslServername,
    ...(ca ? { ca } : {})
  };
}

function crearPool(usuario, password) {
  pg = pg || require("pg");
  const opciones = {
    ssl: opcionesSsl(),
    connectionTimeoutMillis: config.db.timeout,
    idleTimeoutMillis: 30000,
    statement_timeout: 15000,
    max: 10
  };
  const p = config.db.url
    ? new pg.Pool({ connectionString: config.db.url, ...opciones, user: usuario, password })
    : new pg.Pool({
        host: config.db.host,
        port: config.db.port,
        user: usuario,
        password,
        database: config.db.name,
        ...opciones
      });
  p.on("error", (err) => logger.error("Error en el pool de PostgreSQL", err.message));
  return p;
}

function obtener() {
  if (!disponible()) return null;
  if (!pool) pool = crearPool(config.db.user, config.db.password);
  return pool;
}

function obtenerOwner() {
  if (!disponible()) return null;
  if (!ownerPool) ownerPool = crearPool(config.db.ownerUser, config.db.ownerPassword);
  return ownerPool;
}

async function consultar(texto, params) {
  const p = obtener();
  if (!p) throw new Error("PostgreSQL deshabilitado (USE_MEMORY=true).");
  return p.query(texto, params);
}

async function consultarOwner(texto, params) {
  const p = obtenerOwner();
  if (!p) throw new Error("PostgreSQL deshabilitado (USE_MEMORY=true).");
  return p.query(texto, params);
}

async function probar() {
  const p = obtener();
  if (!p) return { ok: false, motivo: "memoria" };
  try {
    await p.query("SELECT 1");
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: e.message };
  }
}

async function cerrar() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (ownerPool) {
    await ownerPool.end();
    ownerPool = null;
  }
}

module.exports = { obtener, obtenerOwner, consultar, consultarOwner, probar, cerrar, disponible };
