// Migrador (CommonJS): aplica database/schema.sql + database/migrations/*.sql.
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { consultarOwner, disponible, cerrar } = require("./pool");

const RAIZ = path.resolve(__dirname, "..", "..", "..");
const ESQUEMA = path.join(RAIZ, "database", "schema.sql");
const MIGRACIONES = path.join(RAIZ, "database", "migrations");

async function main() {
  if (!disponible()) {
    console.log("USE_MEMORY=true: no hay PostgreSQL que migrar. Datos en backend/.data/store.json.");
    return;
  }
  console.log("Aplicando esquema base...");
  await consultarOwner(fs.readFileSync(ESQUEMA, "utf8"));

  const archivos = fs.existsSync(MIGRACIONES)
    ? fs.readdirSync(MIGRACIONES).filter((f) => f.endsWith(".sql")).sort()
    : [];

  for (const archivo of archivos) {
    const version = path.basename(archivo, ".sql");
    const ya = await consultarOwner("SELECT 1 FROM schema_migrations WHERE version = $1", [version]);
    if (ya.rowCount > 0) {
      console.log(`  = ${version} (ya aplicada)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(MIGRACIONES, archivo), "utf8");
    await consultarOwner("BEGIN");
    try {
      await consultarOwner(sql);
      await consultarOwner("INSERT INTO schema_migrations (version) VALUES ($1)", [version]);
      await consultarOwner("COMMIT");
      console.log(`  + ${version}`);
    } catch (e) {
      await consultarOwner("ROLLBACK");
      throw e;
    }
  }
  console.log("Migraciones completadas.");
}

main()
  .catch((e) => {
    console.error("Error en migraciones:", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrar();
  });
