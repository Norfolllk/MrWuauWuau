// Pruebas del adaptador PostgreSQL de estado (sin conexion real).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

process.env.NODE_ENV = "test";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-pgstate-"));

const pgState = require("../src/db/pg-state");
const store = require("../src/db/store");

test.after(() => {
  try {
    fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
  } catch (e) {
    /* noop */
  }
});

test("crearAdaptador consulta y guarda JSONB", async () => {
  const llamadas = [];
  const ad = pgState.crearAdaptador(async (sql, params) => {
    llamadas.push({ sql, params });
    return { rowCount: 0, rows: [] };
  });

  assert.equal(await ad.cargar(), null);
  assert.match(llamadas[0].sql, /SELECT datos FROM app_state_scopes/);
  assert.deepEqual(llamadas[0].params, ["global", ""]);

  await ad.guardar({ a: 1 });
  assert.match(llamadas[1].sql, /INSERT INTO app_state_scopes/);
  assert.equal(llamadas[1].params[0], "global");
  assert.equal(llamadas[1].params[2], JSON.stringify({ a: 1 }));
});

test("store inicializa en modo postgres con adaptador inyectado y hace flush", async () => {
  const guardados = [];
  const fake = {
    cargar: async () => null,
    guardar: async (datos) => {
      guardados.push(JSON.parse(JSON.stringify(datos)));
      return true;
    }
  };

  store._reiniciar();
  const estado = await store.inicializar({ modo: "postgres", adaptador: fake });
  assert.equal(estado.modo, "postgres");
  assert.equal(estado.persistencia, "app_state");
  assert.equal(guardados.length, 1);
  assert.equal(guardados[0].productos.length, 11);

  const d = store.cargar();
  d.pedidos.push({ id: "WW-TEST-PG" });
  store.guardar();
  await store.flush();
  assert.equal(guardados.length, 2);
  assert.ok(guardados[1].pedidos.some((p) => p.id === "WW-TEST-PG"));
});

test("store cae a JSON si PostgreSQL falla", async () => {
  const fake = {
    cargar: async () => {
      throw new Error("sin conexion");
    },
    guardar: async () => true
  };

  store._reiniciar();
  const estado = await store.inicializar({ modo: "postgres", adaptador: fake });
  assert.equal(estado.modo, "json-fallback");
  assert.match(estado.ultimoError, /sin conexion/);
  assert.equal(store.cargar().productos.length, 11);
});
