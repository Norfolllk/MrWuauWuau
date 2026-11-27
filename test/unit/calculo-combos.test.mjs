import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { calcularResumen, calcularLinea, indexarMenu } from "../../backend/src/modules/pedidos/precios.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUTA_MENU = path.resolve(__dirname, "../../packages/shared/data/catalogos/menu.json");
const menu = JSON.parse(fs.readFileSync(RUTA_MENU, "utf8"));

test("precio base de un combo sin extras ni envio", () => {
  const resumen = calcularResumen([{ id: "combo-fruti", qty: 1, picor: "sin" }], menu, "retiro");
  assert.equal(resumen.ok, true);
  assert.equal(resumen.subtotal, 3.5);
  assert.equal(resumen.envio, 0);
  assert.equal(resumen.total, 3.5);
});

test("picor medio suma 0.25 por unidad y extras se acumulan", () => {
  const resumen = calcularResumen(
    [{ id: "mango-uva", qty: 2, picor: "medio", extras: ["chamoy", "gomitas"] }],
    menu,
    "retiro"
  );
  assert.equal(resumen.ok, true);
  // 2.00 + 0.25 + 0.50 + 0.75 = 3.50 por unidad; x2 = 7.00
  assert.equal(resumen.items[0].precioUnitario, 3.5);
  assert.equal(resumen.subtotal, 7);
});

test("el envio de la zona se suma al total", () => {
  const resumen = calcularResumen([{ id: "charola-familiar", qty: 1, picor: "fuego" }], menu, "quito-sur");
  assert.equal(resumen.ok, true);
  // 9.50 + 0.50 = 10.00 + 1.75 envio = 11.75
  assert.equal(resumen.subtotal, 10);
  assert.equal(resumen.envio, 1.75);
  assert.equal(resumen.total, 11.75);
});

test("combos y unidades se calculan por separado", () => {
  const resumen = calcularResumen(
    [
      { id: "combo-gomi", qty: 2 },
      { id: "maracuya-chelada", qty: 3 },
    ],
    menu,
    "retiro"
  );
  assert.equal(resumen.ok, true);
  assert.equal(resumen.unidades, 5);
  assert.equal(resumen.subtotal, 2.5 * 2 + 2.25 * 3);
});

test("rechaza producto inexistente", () => {
  const resumen = calcularResumen([{ id: "no-existe", qty: 1 }], menu, "retiro");
  assert.equal(resumen.ok, false);
  assert.equal(resumen.code, "producto_no_existe");
});

test("rechaza cantidad fuera de rango", () => {
  const resumen = calcularResumen([{ id: "mango-uva", qty: 0 }], menu, "retiro");
  assert.equal(resumen.ok, false);
  assert.equal(resumen.code, "cantidad_invalida");
});

test("rechaza nivel de picor desconocido", () => {
  const resumen = calcularResumen([{ id: "mango-uva", qty: 1, picor: "inferno" }], menu, "retiro");
  assert.equal(resumen.ok, false);
  assert.equal(resumen.code, "picor_invalido");
});

test("rechaza extra desconocido", () => {
  const resumen = calcularResumen([{ id: "mango-uva", qty: 1, extras: ["oro"] }], menu, "retiro");
  assert.equal(resumen.ok, false);
  assert.equal(resumen.code, "extra_invalido");
});

test("rechaza pedido vacio", () => {
  const resumen = calcularResumen([], menu, "retiro");
  assert.equal(resumen.ok, false);
  assert.equal(resumen.code, "pedido_vacio");
});

test("indexarMenu expone los 11 productos y las 4 zonas", () => {
  const indice = indexarMenu(menu);
  assert.equal(indice.productos.size, 11);
  assert.equal(indice.entrega.size, 4);
  assert.equal(indice.picor.size, 4);
});

test("calcularLinea conserva la nota y el label de picor", () => {
  const indice = indexarMenu(menu);
  const linea = calcularLinea(
    { id: "arma-el-tuyo", qty: 1, picor: "suave", extras: ["chile"], nota: "sin cebolla" },
    indice
  );
  assert.equal(linea.ok, true);
  assert.equal(linea.item.nota, "sin cebolla");
  assert.equal(linea.item.picorLabel, "Suave");
  assert.deepEqual(linea.item.extrasLabel, ["Chile en polvo"]);
});
