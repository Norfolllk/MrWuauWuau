// Pruebas del servicio de IA (modulo CommonJS).
import test from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ai = require("../../services/ai/main.js");

test("prediccion de demanda con serie valida", () => {
  const r = ai.predecirDemanda({ serie: [10, 12, 11, 13, 14, 15, 16], dias: 3 });
  assert.equal(r.ok, true);
  assert.equal(r.proyeccion.length, 3);
  assert.ok(r.media > 0);
  assert.ok(r.proyeccion.every((n) => n >= 0));
});

test("prediccion de demanda sin datos devuelve serie vacia", () => {
  const r = ai.predecirDemanda({ serie: [] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.proyeccion, []);
});

test("recomendacion prioriza afinidad y evita productos ya comprados", () => {
  const productos = [
    { id: "a", nombre: "A", categoria: "combos", tags: ["favorito"] },
    { id: "b", nombre: "B", categoria: "combos" },
    { id: "c", nombre: "C", categoria: "vasos" }
  ];
  const historial = [{ producto_id: "c", categoria: "vasos" }, { categoria: "combos" }];
  const r = ai.recomendar({ productos, historial, limite: 2 });
  assert.equal(r.ok, true);
  assert.equal(r.recomendaciones.length, 2);
  assert.ok(!r.recomendaciones.some((x) => x.id === "c"));
  assert.equal(r.recomendaciones[0].id, "a");
});

test("procesamiento cuenta tokens", () => {
  const r = ai.procesarTexto("hola mundo desde wuau");
  assert.equal(r.ok, true);
  assert.equal(r.tokens, 4);
});
