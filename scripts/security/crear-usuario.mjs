// Crea un usuario de staff con PIN (ESM).
// Uso: node scripts/security/crear-usuario.mjs "Nombre" 1234
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
process.chdir(RAIZ);

const [, , nombre, pin] = process.argv;
if (!nombre || !/^\d{4}$/.test(pin || "")) {
  console.error('Uso: node scripts/security/crear-usuario.mjs "Nombre" 1234');
  process.exit(1);
}
const store = require("../../backend/src/db/store");
const bcrypt = require("bcryptjs");
const config = require("../../backend/src/config");

const d = store.cargar();
if (d.usuarios.some((u) => u.nombre.toLowerCase() === nombre.toLowerCase())) {
  console.error("Ese nombre ya existe.");
  process.exit(1);
}
const id = store.nuevoId("u");
d.usuarios.push({ id, nombre, usuario: null, rol: "staff", activo: true, pin: null, pin_hash: bcrypt.hashSync(pin, config.auth.bcryptRounds), creado: new Date().toISOString() });
d.turnos[id] = { abierto: false, abierto_en: null, cerrado_en: null };
store.guardar();
console.log(`Usuario creado: ${nombre} (PIN ${pin})`);
