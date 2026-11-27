// Seed (CommonJS): carga catalogo, contenido y usuarios demo.
// Con USE_MEMORY=true solo regenera backend/.data/store.json (via db/store).
"use strict";

const bcrypt = require("bcryptjs");
const config = require("../config");
const store = require("./store");
const seedData = require("./seed-data");
const { consultarOwner, disponible, cerrar } = require("./pool");

async function main() {
  await store.inicializar();

  if (!disponible()) {
    store.resetear();
    const d = store.cargar();
    const admin = d.usuarios.find((u) => u.rol === "admin");
    if (admin) {
      if (!admin.password_hash) admin.password_hash = bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds);
      admin.activo = true;
      admin.bloqueado = false;
      admin.sesionVersion = Number(admin.sesionVersion || 1);
    }
    const staff = d.usuarios.find((u) => u.rol === "staff");
    if (staff) {
      staff.pin = null;
      staff.pin_hash = bcrypt.hashSync(config.auth.staffPin, config.auth.bcryptRounds);
      staff.activo = true;
      staff.bloqueado = false;
      staff.sesionVersion = Number(staff.sesionVersion || 1);
    }
    store.guardar();
    await store.flush();
    console.log("Seed en memoria regenerado en " + store.ARCHIVO);
    return;
  }

  const menu = seedData.MENU;

  for (const p of menu.products) {
    await consultarOwner(
      `INSERT INTO productos (id, tipo, nombre, descripcion, precio, imagen, logo, orden, activo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion,
         precio = EXCLUDED.precio, activo = EXCLUDED.activo`,
      [p.id, p.categoria === "combos" ? "combo" : "individual", p.nombre, p.descripcion || "", p.precio, p.img || "", p.logo || "", 0, p.id !== "gomitas-colastina"]
    );
  }

  for (const [i, c] of [
    ["WUAU10", 10, true],
    ["FERIA15", 15, true],
    ["NAVIDAD20", 20, false]
  ].entries()) {
    await consultarOwner(
      "INSERT INTO cupones (codigo, porcentaje, activo) VALUES ($1,$2,$3) ON CONFLICT (codigo) DO NOTHING",
      [c[0], c[1], c[2]]
    );
  }

  const adminHash = bcrypt.hashSync(config.auth.adminPassword, config.auth.bcryptRounds);
  await consultarOwner(
    `INSERT INTO usuarios (nombre, usuario, rol, password_hash, activo)
     VALUES ($1,$2,'admin',$3,true)
     ON CONFLICT (usuario) DO NOTHING`,
    [config.auth.adminNombre, config.auth.adminUsuario, adminHash]
  );

  const staffHash = bcrypt.hashSync(config.auth.staffPin, config.auth.bcryptRounds);
  await consultarOwner(
    `INSERT INTO usuarios (nombre, rol, pin_hash, activo) VALUES ($1,'staff',$2,true)
     ON CONFLICT DO NOTHING`,
    [config.auth.staffNombre, staffHash]
  );

  // Sincroniza el estado compatible (app_state) con el hash del admin/staff.
  const d = store.cargar();
  const admin = d.usuarios.find((u) => u.rol === "admin");
  if (admin) {
    admin.password_hash = adminHash;
    admin.activo = true;
  }
  const staff = d.usuarios.find((u) => u.rol === "staff");
  if (staff) {
    staff.pin = null;
    staff.pin_hash = staffHash;
    staff.activo = true;
  }
  store.guardar();
  await store.flush();

  console.log("Seed PostgreSQL completado: " + menu.products.length + " productos, admin y staff.");
}

main()
  .catch((e) => {
    console.error("Error en seed:", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrar();
  });
