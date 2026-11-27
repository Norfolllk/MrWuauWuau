// Rota el PIN de un usuario de staff (ESM).
// Uso: node scripts/security/rotar-clave.mjs "Nombre" 5678
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
process.chdir(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));

const [, , nombre, pin] = process.argv;
if (!nombre || !/^\d{4}$/.test(pin || "")) {
  console.error('Uso: node scripts/security/rotar-clave.mjs "Nombre" 5678');
  process.exit(1);
}
const store = require("../../backend/src/db/store");
const bcrypt = require("bcryptjs");
const config = require("../../backend/src/config");
const d = store.cargar();
const u = d.usuarios.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
if (!u) { console.error("Usuario no encontrado."); process.exit(1); }
u.pin = null;
u.pin_hash = bcrypt.hashSync(pin, config.auth.bcryptRounds);
u.bloqueado = false;
store.guardar();
console.log("PIN actualizado para " + u.nombre);
