// Crea el administrador y el staff demo en el store (CommonJS).
// Uso: node scripts/seed-demo-users.cjs
"use strict";

const path = require("node:path");
process.chdir(path.resolve(__dirname, ".."));
const bcrypt = require("bcryptjs");
const config = require("../backend/src/config");
const store = require("../backend/src/db/store");

const d = store.cargar();

const admin = d.usuarios.find((u) => u.rol === "admin");
if (admin) {
  admin.password_hash = bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds);
  admin.usuario = admin.usuario || config.auth.adminUsuario;
  admin.activo = true;
} else {
  d.usuarios.push({
    id: "u-admin",
    nombre: config.auth.adminNombre,
    usuario: config.auth.adminUsuario,
    rol: "admin",
    activo: true,
    password_hash: bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds),
    creado: new Date().toISOString()
  });
}

const staff = d.usuarios.find((u) => u.rol === "staff");
if (staff) {
  staff.pin = null;
  staff.pin_hash = bcrypt.hashSync(config.auth.staffPin, config.auth.bcryptRounds);
  staff.activo = true;
  d.turnos[staff.id] = d.turnos[staff.id] || { abierto: true, abierto_en: new Date().toISOString(), cerrado_en: null };
} else {
  const id = store.nuevoId("u");
  d.usuarios.push({ id, nombre: config.auth.staffNombre, usuario: null, rol: "staff", activo: true, pin: null, pin_hash: bcrypt.hashSync(config.auth.staffPin, config.auth.bcryptRounds), creado: new Date().toISOString() });
  d.turnos[id] = { abierto: true, abierto_en: new Date().toISOString(), cerrado_en: null };
}

store.guardar();
console.log("Usuarios demo listos: admin/" + config.auth.adminPassword + " y " + config.auth.staffNombre + "/" + config.auth.staffPin);
