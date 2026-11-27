// Prueba de la capa compartida (ESM).
import test from "node:test";
import assert from "node:assert";
import { validarPedido } from "../../packages/shared/data/schemas/index.js";
import { money, slug, telefonoValido } from "../../packages/utils/src/index.js";

test("validarPedido acepta un pedido correcto", () => {
  const r = validarPedido({ nombre: "Ana", telefono: "0991234567", tipo_entrega: "recoger", items: [{ producto_id: "combo-gomi", cantidad: 1 }] });
  assert.equal(r.ok, true);
});

test("validarPedido exige direccion para domicilio", () => {
  const r = validarPedido({ nombre: "Ana", telefono: "0991234567", tipo_entrega: "domicilio", items: [{ producto_id: "combo-gomi", cantidad: 1 }] });
  assert.equal(r.ok, false);
  assert.ok(r.errores.some((e) => e.campo === "direccion"));
});

test("utilidades: money, slug y telefono", () => {
  assert.equal(money(2.5), "$2.50");
  assert.equal(slug("Piña Enchilada + Gusanitos"), "pina-enchilada-gusanitos");
  assert.equal(telefonoValido("0991234567"), true);
  assert.equal(telefonoValido("123"), false);
});
