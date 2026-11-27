// Rate limit compartido: PostgreSQL para multiples instancias, memoria como fallback.
"use strict";

const config = require("../config");
const { consultar } = require("../db/pool");
const logger = require("../utils/logger");

const memoria = new Map();
let limpieza = 0;

const SQL_HIT =
  "INSERT INTO rate_limits (bucket, contador, ventana, expira_en) VALUES ($1, 1, $2, $3) " +
  "ON CONFLICT (bucket) DO UPDATE SET " +
  "contador = CASE WHEN rate_limits.ventana = EXCLUDED.ventana THEN rate_limits.contador + 1 ELSE 1 END, " +
  "ventana = EXCLUDED.ventana, expira_en = EXCLUDED.expira_en " +
  "RETURNING contador";

function memoriaHit(bucket, ventanaMs) {
  const ahora = Date.now();
  let b = memoria.get(bucket);
  if (!b || ahora - b.inicio >= ventanaMs) {
    b = { inicio: ahora, cuenta: 0 };
    memoria.set(bucket, b);
  }
  b.cuenta += 1;
  if (++limpieza % 500 === 0) {
    for (const [k, v] of memoria) {
      if (ahora - v.inicio >= ventanaMs) memoria.delete(k);
    }
  }
  return b.cuenta;
}

async function postgresHit(bucket, ventanaMs) {
  const ventana = Math.floor(Date.now() / ventanaMs);
  const expira = new Date(Date.now() + ventanaMs * 2);
  const r = await consultar(SQL_HIT, [bucket, ventana, expira]);
  if (limpieza++ % 500 === 0) {
    consultar("DELETE FROM rate_limits WHERE expira_en < now() - interval '5 minutes'").catch(() => {});
  }
  return Number(r.rows[0].contador);
}

async function hit(bucket, ventanaMs) {
  if (config.limites.store === "postgres" && !config.db.memoria) {
    try {
      return await postgresHit(bucket, ventanaMs);
    } catch (e) {
      logger.warn("Rate limit PostgreSQL no disponible; fallback en memoria: " + e.message);
    }
  }
  return memoriaHit(bucket, ventanaMs);
}

module.exports = { hit, memoriaHit };
