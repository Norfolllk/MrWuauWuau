// Verificacion de persistencia (CommonJS).
// Uso: npm run db:verify
// Con USE_MEMORY=true verifica el store JSON; con PostgreSQL prueba la conexion,
// carga/guarda app_state y reporta el estado.
"use strict";

const config = require("../config");
const store = require("./store");
const { probar, cerrar } = require("./pool");

async function main() {
  const persistencia = await store.inicializar();
  const d = store.cargar();
  const resumen = {
    modo: persistencia.modo,
    persistencia: persistencia.persistencia,
    productos: Array.isArray(d.productos) ? d.productos.length : 0,
    pedidos: Array.isArray(d.pedidos) ? d.pedidos.length : 0,
    clientes: Array.isArray(d.clientes) ? d.clientes.length : 0,
    ultimoError: persistencia.ultimoError || null
  };

  if (config.db.memoria) {
    console.log("Persistencia JSON OK:", JSON.stringify(resumen));
    return;
  }

  const prueba = await probar();
  if (!prueba.ok) {
    console.error("PostgreSQL no disponible:", prueba.motivo);
    process.exitCode = 1;
    return;
  }

  await store.flush();
  console.log("PostgreSQL OK:", JSON.stringify(resumen));
}

main()
  .catch((e) => {
    console.error("Error verificando persistencia:", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrar();
  });
