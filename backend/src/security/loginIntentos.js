// Bloqueos de login compartidos (PostgreSQL) con fallback en memoria.
"use strict";

const crypto = require("node:crypto");
const config = require("../config");
const { consultar } = require("../db/pool");
const logger = require("../utils/logger");

const MAX = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const memoria = new Map();

function bucket(clave) {
  return crypto.createHash("sha256").update(String(clave)).digest("hex");
}

function memoriaEstado(clave) {
  const b = memoria.get(clave);
  if (!b) return { bloqueado: false, restante: 0 };
  if (b.hasta && b.hasta > Date.now()) return { bloqueado: true, restante: Math.ceil((b.hasta - Date.now()) / 1000) };
  if (b.hasta) memoria.delete(clave);
  return { bloqueado: false, restante: 0 };
}

async function estado(clave) {
  const b = bucket(clave);
  if (config.limites.store === "postgres" && !config.db.memoria) {
    try {
      const r = await consultar("SELECT bloqueado_hasta FROM auth_intentos WHERE bucket=$1", [b]);
      if (r.rowCount && r.rows[0].bloqueado_hasta && new Date(r.rows[0].bloqueado_hasta) > new Date()) {
        return { bloqueado: true, restante: Math.ceil((new Date(r.rows[0].bloqueado_hasta) - Date.now()) / 1000) };
      }
      return { bloqueado: false, restante: 0 };
    } catch (e) {
      logger.warn("Lockout PostgreSQL no disponible; fallback en memoria: " + e.message);
    }
  }
  return memoriaEstado(clave);
}

async function fallo(clave) {
  const b = bucket(clave);
  if (config.limites.store === "postgres" && !config.db.memoria) {
    try {
      const r = await consultar(
        "INSERT INTO auth_intentos (bucket, fallos, bloqueado_hasta, actualizado_en) VALUES ($1, 1, NULL, now()) " +
        "ON CONFLICT (bucket) DO UPDATE SET " +
        "fallos = CASE WHEN auth_intentos.bloqueado_hasta IS NOT NULL AND auth_intentos.bloqueado_hasta > now() THEN auth_intentos.fallos " +
        "WHEN auth_intentos.bloqueado_hasta IS NOT NULL THEN 1 ELSE auth_intentos.fallos + 1 END, " +
        "bloqueado_hasta = CASE WHEN (CASE WHEN auth_intentos.bloqueado_hasta IS NOT NULL AND auth_intentos.bloqueado_hasta > now() THEN auth_intentos.fallos " +
        "WHEN auth_intentos.bloqueado_hasta IS NOT NULL THEN 1 ELSE auth_intentos.fallos + 1 END) >= $2 " +
        "THEN now() + interval '15 minutes' ELSE NULL END, actualizado_en = now() " +
        "RETURNING fallos, bloqueado_hasta",
        [b, MAX]
      );
      return r.rows[0];
    } catch (e) {
      logger.warn("Lockout PostgreSQL no disponible; fallback en memoria: " + e.message);
    }
  }
  const m = memoria.get(clave) || { n: 0, hasta: 0 };
  m.n += 1;
  if (m.n >= MAX) {
    m.hasta = Date.now() + BLOQUEO_MS;
    m.n = 0;
  }
  memoria.set(clave, m);
  return { fallos: m.n, bloqueado_hasta: m.hasta ? new Date(m.hasta) : null };
}

async function exito(clave) {
  const b = bucket(clave);
  memoria.delete(clave);
  if (config.limites.store === "postgres" && !config.db.memoria) {
    try {
      await consultar("DELETE FROM auth_intentos WHERE bucket=$1", [b]);
    } catch (e) {
      logger.warn("No se pudo limpiar lockout PostgreSQL: " + e.message);
    }
  }
}

module.exports = { estado, fallo, exito };
