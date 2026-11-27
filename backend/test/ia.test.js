// Pruebas del cliente de IA (fallback local y modo remoto).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-ia-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.NODE_ENV = "test";
process.env.AI_SERVICE_URL = "";
process.env.AI_SERVICE_API_KEY = "";

const ia = require("../src/modules/ia/cliente");

test.after(() => {
  try {
    fs.rmSync(DIR, { recursive: true, force: true });
  } catch (e) {
    /* noop */
  }
});

test("prediccion local sobre una serie", async () => {
  const r = await ia.predecir({ serie: [10, 12, 11, 13, 14, 15, 16], dias: 3 });
  assert.equal(r.ok, true);
  assert.equal(r.fuente, "local");
  assert.equal(r.proyeccion.length, 3);
});

test("prediccion local sin datos", async () => {
  const r = await ia.predecir({ serie: [] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.proyeccion, []);
});

test("recomendacion local usa el catalogo si no recibe productos", async () => {
  const r = await ia.recomendar({ historial: [{ producto_id: "combo-fruti", categoria: "combos" }], limite: 3 });
  assert.equal(r.ok, true);
  assert.equal(r.fuente, "local");
  assert.equal(r.recomendaciones.length, 3);
  assert.ok(!r.recomendaciones.some((x) => x.id === "combo-fruti"));
});

test("procesamiento local cuenta tokens", async () => {
  const r = await ia.procesar({ texto: "hola mundo desde wuau" });
  assert.equal(r.ok, true);
  assert.equal(r.tokens, 4);
});

test("si el servicio IA responde, se usa y se marca fuente remoto", async () => {
  const servidor = http.createServer((req, res) => {
    if (req.url === "/prediccion") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, media: 99, tendencia: 1, proyeccion: [1, 2, 3] }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => servidor.listen(0, "127.0.0.1", resolve));

  // El cliente lee la URL en cada llamada a traves de config.ia.
  const config = require("../src/config");
  const anterior = config.ia.url;
  config.ia.url = "http://127.0.0.1:" + servidor.address().port;
  try {
    const r = await ia.predecir({ serie: [1, 2, 3] });
    assert.equal(r.fuente, "remoto");
    assert.equal(r.media, 99);
  } finally {
    config.ia.url = anterior;
    await new Promise((resolve) => servidor.close(resolve));
  }
});
