// Crea/asegura el rol de aplicación (no superusuario) y sus GRANT para pruebas RLS.
import { Pool } from "pg";

const base = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "golosinas"
};

const owner = new Pool({
  ...base,
  user: process.env.DB_MIGRATE_USER || process.env.DB_USER || "golosinas",
  password: process.env.DB_MIGRATE_PASSWORD || process.env.DB_PASSWORD
});

const appUser = process.env.APP_DB_USER || "golosinas_app";
const appPass = process.env.APP_DB_PASSWORD || "golosinas_app_ci";
const ident = '"' + appUser.replace(/"/g, '""') + '"';
const lit = appPass.replace(/'/g, "''");

try {
  const existe = await owner.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [appUser]);
  if (!existe.rowCount) {
    await owner.query(`CREATE ROLE ${ident} LOGIN PASSWORD '${lit}' NOSUPERUSER NOBYPASSRLS`);
  } else {
    await owner.query(`ALTER ROLE ${ident} LOGIN PASSWORD '${lit}' NOSUPERUSER NOBYPASSRLS`);
  }
  await owner.query(`GRANT USAGE ON SCHEMA public TO ${ident}`);
  await owner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${ident}`);
  await owner.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${ident}`);
  await owner.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${ident}`);
  await owner.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${ident}`);
  console.log("Rol de aplicación listo: " + appUser);
} catch (e) {
  console.error("No se pudo preparar el rol de aplicación:", e.message);
  process.exitCode = 1;
} finally {
  await owner.end();
}
