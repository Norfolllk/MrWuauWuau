// Bootstrap (CommonJS): asegura el administrador y los datos base.
"use strict";

const bcrypt = require("bcryptjs");
const config = require("../config");
const store = require("./store");
const { consultarOwner, disponible, cerrar } = require("./pool");

async function main() {
  await store.inicializar();
  const d = store.cargar();
  // En modo JSON, el usuario admin ya viene en el seed.
  const existe = d.usuarios.some((u) => u.rol === "admin");
  if (!existe) {
    d.usuarios.push({
      id: "u-admin",
      nombre: config.auth.adminNombre,
      usuario: config.auth.adminUsuario,
      rol: "admin",
      activo: true,
      password_hash: bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds),
      creado: new Date().toISOString()
    });
    store.guardar();
    console.log("Administrador creado en el store JSON.");
  } else {
    const admin = d.usuarios.find((u) => u.rol === "admin");
    if (admin && !admin.password_hash) {
      admin.password_hash = bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds);
      store.guardar();
      console.log("Hash del administrador agregado en el store JSON.");
    } else {
      console.log("Administrador ya existe (store JSON).");
    }
  }

  if (disponible()) {
    const hash = bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds);
    await consultarOwner(
      `INSERT INTO usuarios (nombre, usuario, rol, password_hash, activo)
       VALUES ($1,$2,'admin',$3,true)
       ON CONFLICT (usuario) DO UPDATE SET password_hash = EXCLUDED.password_hash, activo = true`,
      [config.auth.adminNombre, config.auth.adminUsuario, hash]
    );
    console.log("Administrador sincronizado en PostgreSQL.");
  }

  await store.flush();
}

main()
  .catch((e) => {
    console.error("Error en bootstrap:", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrar();
  });
