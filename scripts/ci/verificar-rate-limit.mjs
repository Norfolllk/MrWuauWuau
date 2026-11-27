#!/usr/bin/env node
// Verifica el rate limit compartido en PostgreSQL.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import dotenv from "dotenv";

const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
for (const archivo of [join(RAIZ, ".env.local"), join(RAIZ, ".env")]) {
  if (existsSync(archivo)) dotenv.config({ path: archivo, override: false, quiet: true });
}
if (String(process.env.USE_MEMORY || "true") === "true" || String(process.env.RATE_LIMIT_STORE || "memory") !== "postgres") {
  console.log("Rate limit PostgreSQL deshabilitado: nada que verificar.");
  process.exit(0);
}

const require = createRequire(import.meta.url);
const { hit } = require("../../backend/src/security/rateLimitStore.js");
const { consultar, cerrar } = require("../../backend/src/db/pool.js");
const bucket = "verify-" + Date.now();
const valores = await Promise.all(Array.from({ length: 10 }, () => hit(bucket, 60000)));
const okConteo = [...valores].sort((a, b) => a - b).join(",") === "1,2,3,4,5,6,7,8,9,10";
const fila = await consultar("SELECT contador FROM rate_limits WHERE bucket=$1", [bucket]);
const okFila = fila.rowCount === 1 && Number(fila.rows[0].contador) === 10;
await consultar("DELETE FROM rate_limits WHERE bucket=$1", [bucket]);
await cerrar();
if (okConteo && okFila) {
  console.log("Rate limit PostgreSQL OK: 10 incrementos atómicos.");
} else {
  console.error("Rate limit PostgreSQL FALLÓ", { valores, fila: fila.rows });
  process.exitCode = 1;
}
