// Capa de persistencia del backend (CommonJS).
// Modos:
//   json         -> backend/.data/store.json (por defecto, sin dependencias)
//   postgres     -> tabla app_state (JSONB) via pg-state.js
//   json-fallback-> PostgreSQL configurado pero no disponible; se usa JSON
//
// La API sigue siendo sincrona (cargar/guardar); en PostgreSQL los cambios se
// vuelcan con debounce y `flush()` permite esperar la escritura.
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const config = require("../config");
const seedData = require("./seed-data");
const pgState = require("./pg-state");
const cifrado = require("../security/cifrado");

const ARCHIVO = path.join(config.datos.dir, "store.json");
let datos = null;
let modo = config.db.memoria ? "json" : "postgres";
let adaptador = pgState;
let inicializado = false;
let flushTimer = null;
let flushPromise = null;
let ultimoError = null;

function leerArchivo() {
  try {
    if (fs.existsSync(ARCHIVO)) {
      return cifrado.descifrarEstado(JSON.parse(fs.readFileSync(ARCHIVO, "utf8")));
    }
  } catch (e) {
    // Archivo corrupto o clave distinta: se regenera desde el seed.
  }
  return null;
}

function escribirArchivo() {
  try {
    fs.mkdirSync(config.datos.dir, { recursive: true });
    const contenido = cifrado.cifrarEstado(datos);
    fs.writeFileSync(ARCHIVO, JSON.stringify(contenido, null, 2), "utf8");
  } catch (e) {
    // En entornos de solo lectura (serverless) se mantiene en memoria.
  }
}

function cargar() {
  if (datos) return datos;
  datos = leerArchivo() || seedData.seed();
  if (!leerArchivo()) escribirArchivo();
  return datos;
}

function programarFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushPromise = Promise.resolve(adaptador.guardar(cifrado.cifrarEstado(datos)))
      .then(() => {
        ultimoError = null;
      })
      .catch((e) => {
        ultimoError = e.message;
      });
  }, 40);
  if (flushTimer.unref) flushTimer.unref();
}

function guardar() {
  if (!datos) return;
  if (modo === "postgres") {
    programarFlush();
    return;
  }
  escribirArchivo();
}

async function flush() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
    flushPromise = Promise.resolve(adaptador.guardar(cifrado.cifrarEstado(datos)))
      .then(() => {
        ultimoError = null;
      })
      .catch((e) => {
        ultimoError = e.message;
      });
  }
  if (flushPromise) await flushPromise;
}

async function inicializar(opciones = {}) {
  const modoObjetivo = opciones.modo || (config.db.memoria ? "json" : "postgres");
  if (opciones.adaptador) adaptador = opciones.adaptador;
  if (inicializado && modo === modoObjetivo) return estado();

  if (modoObjetivo === "json") {
    modo = "json";
    cargar();
    inicializado = true;
    return estado();
  }

  try {
    const remoto = cifrado.descifrarEstado(await adaptador.cargar());
    datos = remoto || seedData.seed();
    modo = "postgres";
    inicializado = true;
    if (!remoto) await adaptador.guardar(datos);
    ultimoError = null;
  } catch (e) {
    ultimoError = e.message;
    // Fallback: no detener la app si PostgreSQL no responde.
    modo = "json-fallback";
    inicializado = true;
    datos = leerArchivo() || seedData.seed();
    if (!leerArchivo()) escribirArchivo();
  }
  return estado();
}

function resetear() {
  datos = seedData.seed();
  guardar();
  return datos;
}

function registrarActividad(portal, texto) {
  const d = cargar();
  d.actividad.unshift({ fecha: new Date().toISOString(), portal, texto });
  if (d.actividad.length > 300) d.actividad.length = 300;
  guardar();
}

function nuevoId(prefijo) {
  return prefijo + "-" + Math.random().toString(36).slice(2, 8);
}

function estado() {
  return {
    modo,
    inicializado,
    ultimoError,
    archivo: ARCHIVO,
    persistencia: modo === "postgres" ? "app_state" : "json"
  };
}

// Solo para pruebas: reinicia el estado en memoria del modulo.
function _reiniciar() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
  flushPromise = null;
  datos = null;
  inicializado = false;
  ultimoError = null;
  modo = config.db.memoria ? "json" : "postgres";
  adaptador = pgState;
}

module.exports = {
  cargar,
  guardar,
  flush,
  inicializar,
  resetear,
  registrarActividad,
  nuevoId,
  estado,
  ARCHIVO,
  _reiniciar
};
