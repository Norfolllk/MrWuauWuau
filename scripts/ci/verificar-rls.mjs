#!/usr/bin/env node
// Verifica RLS real: FORCE, políticas y aislamiento con el rol de aplicación.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { Pool } from "pg";

const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
for (const archivo of [join(RAIZ, ".env.local"), join(RAIZ, ".env")]) {
  if (existsSync(archivo)) dotenv.config({ path: archivo, override: false, quiet: true });
}

if (String(process.env.USE_MEMORY || "true") === "true") {
  console.log("USE_MEMORY=true: nada que verificar (sin PostgreSQL).");
  process.exit(0);
}

const ssl = String(process.env.DB_SSL || "false") === "true"
  ? { rejectUnauthorized: true, servername: process.env.DB_SSL_SERVERNAME || process.env.DB_HOST || "localhost", ca: process.env.DB_SSL_CA ? (await import("node:fs")).readFileSync(process.env.DB_SSL_CA, "utf8") : undefined }
  : undefined;
const base = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "golosinas",
  ssl,
  connectionTimeoutMillis: 5000
};
const app = new Pool({ ...base, user: process.env.DB_USER || "golosinas_app", password: process.env.DB_PASSWORD });
const owner = new Pool({
  ...base,
  user: process.env.DB_MIGRATE_USER || process.env.DB_USER || "golosinas",
  password: process.env.DB_MIGRATE_PASSWORD || process.env.DB_PASSWORD
});

const SENSIBLES = ["usuarios", "refresh_tokens", "clientes", "pedidos", "pagos", "comprobantes", "app_state", "app_state_scopes", "portal_sesiones"];
let fallos = 0;
const ok = (nombre, cond, extra = "") => {
  console.log(`${cond ? "OK  " : "FALLO"} ${nombre}${extra ? " - " + extra : ""}`);
  if (!cond) fallos += 1;
};

try {
  const tablas = await app.query(
    "SELECT tablename, rowsecurity, relforcerowsecurity FROM pg_tables t JOIN pg_class c ON c.relname=t.tablename WHERE t.schemaname='public' AND t.tablename = ANY($1)",
    [SENSIBLES]
  );
  for (const t of SENSIBLES) {
    const fila = tablas.rows.find((r) => r.tablename === t);
    ok(`RLS ${t}`, fila && fila.rowsecurity && fila.relforcerowsecurity);
  }

  const marca = "rls-" + Date.now();
  await owner.query("INSERT INTO app_state_scopes (scope, owner_id, datos) VALUES ($1,$2,'{}'::jsonb)", ["portal:" + marca, marca]);
  await owner.query("INSERT INTO usuarios (nombre, rol) VALUES ($1,'staff')", ["RLS " + marca]);
  try {
    const sinRol = await app.query("SELECT count(*)::int AS n FROM app_state_scopes WHERE scope=$1", ["portal:" + marca]);
    ok("app_state_scopes aislado sin rol", sinRol.rows[0].n === 0, String(sinRol.rows[0].n));

    const cliente = await app.connect();
    try {
      await cliente.query("BEGIN");
      await cliente.query("SELECT set_config('app.rol',$1,true)", [marca]);
      const conRol = await cliente.query("SELECT count(*)::int AS n FROM app_state_scopes WHERE scope=$1", ["portal:" + marca]);
      ok("app_state_scopes visible para su rol", conRol.rows[0].n === 1, String(conRol.rows[0].n));
      await cliente.query("ROLLBACK");
    } finally {
      cliente.release();
    }

    const usuarios = await app.query("SELECT count(*)::int AS n FROM usuarios WHERE nombre=$1", ["RLS " + marca]);
    ok("usuarios oculto para app sin rol admin", usuarios.rows[0].n === 0, String(usuarios.rows[0].n));

    const adminCliente = await app.connect();
    try {
      await adminCliente.query("BEGIN");
      await adminCliente.query("SELECT set_config('app.rol','admin',true)");
      const admin = await adminCliente.query("SELECT count(*)::int AS n FROM usuarios WHERE nombre=$1", ["RLS " + marca]);
      ok("usuarios visible como admin", admin.rows[0].n === 1, String(admin.rows[0].n));
      await adminCliente.query("ROLLBACK");
    } finally {
      adminCliente.release();
    }
  } finally {
    await owner.query("DELETE FROM app_state_scopes WHERE scope=$1", ["portal:" + marca]);
    await owner.query("DELETE FROM usuarios WHERE nombre=$1", ["RLS " + marca]);
  }
} catch (e) {
  console.error("No se pudo verificar RLS:", e.message);
  process.exitCode = 1;
} finally {
  await app.end();
  await owner.end();
}

if (!process.exitCode) console.log(fallos ? `\n${fallos} fallos` : "\nRLS OK");
process.exitCode = fallos === 0 ? 0 : 1;
