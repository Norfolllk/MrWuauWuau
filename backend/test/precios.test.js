// Tests unitarios de calculo de precios y validaciones.
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const precios = require("../src/modules/pedidos/precios");

const MENU = {
  products: [
    { id: "combo-fruti", nombre: "Fruti Chelada", categoria: "combos", precio: 3.5 },
    { id: "combo-gomi", nombre: "Gomi Chelada", categoria: "combos", precio: 2.5 }
  ],
  picor: [
    { id: "sin", label: "Sin picor", precio: 0 },
    { id: "medio", label: "Medio", precio: 0.25 },
    { id: "fuego", label: "Fuego", precio: 0.5 }
  ],
  extras: [
    { id: "chamoy", label: "Extra chamoy", precio: 0.5 },
    { id: "gomitas", label: "Extra gomitas", precio: 0.75 }
  ],
  delivery: [
    { id: "retiro", label: "Retiro", precio: 0 },
    { id: "quito-norte", label: "Quito Norte", precio: 1.5 }
  ]
};

test("calcula una linea con picor y extras", () => {
  const r = precios.calcularResumen(
    [{ id: "combo-fruti", qty: 2, picor: "medio", extras: ["chamoy"] }],
    MENU,
    "retiro"
  );
  assert.equal(r.ok, true);
  assert.equal(r.items[0].precioUnitario, 4.25);
  assert.equal(r.items[0].subtotal, 8.5);
  assert.equal(r.subtotal, 8.5);
  assert.equal(r.envio, 0);
  assert.equal(r.total, 8.5);
  assert.equal(r.unidades, 2);
});

test("suma el envio de la zona", () => {
  const r = precios.calcularResumen([{ id: "combo-gomi", qty: 1 }], MENU, "quito-norte");
  assert.equal(r.ok, true);
  assert.equal(r.subtotal, 2.5);
  assert.equal(r.envio, 1.5);
  assert.equal(r.total, 4);
});

test("rechaza producto desconocido", () => {
  const r = precios.calcularResumen([{ id: "no-existe", qty: 1 }], MENU, "retiro");
  assert.equal(r.ok, false);
  assert.equal(r.code, "producto_no_existe");
});

test("rechaza cantidad fuera de rango", () => {
  const r = precios.calcularResumen([{ id: "combo-gomi", qty: 0 }], MENU, "retiro");
  assert.equal(r.ok, false);
  assert.equal(r.code, "cantidad_invalida");
  const r2 = precios.calcularResumen([{ id: "combo-gomi", qty: 51 }], MENU, "retiro");
  assert.equal(r2.code, "cantidad_invalida");
});

test("rechaza pedido vacio", () => {
  const r = precios.calcularResumen([], MENU, "retiro");
  assert.equal(r.ok, false);
  assert.equal(r.code, "pedido_vacio");
});

test("aplica cupon porcentual sobre el subtotal", () => {
  const base = precios.calcularResumen([{ id: "combo-fruti", qty: 2 }], MENU, "quito-norte");
  const conCupon = precios.aplicarCupon(base, 10);
  assert.equal(conCupon.descuento, 0.7);
  assert.equal(conCupon.total, 7.8);
});

test("los centavos no generan errores de coma flotante", () => {
  const r = precios.calcularResumen(
    [
      { id: "combo-fruti", qty: 3, picor: "fuego" },
      { id: "combo-gomi", qty: 1, extras: ["gomitas", "chamoy"] }
    ],
    MENU,
    "quito-norte"
  );
  assert.equal(r.ok, true);
  assert.equal(r.subtotal, 15.75);
  assert.equal(r.total, 17.25);
});
