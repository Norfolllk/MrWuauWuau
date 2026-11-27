// Verifica que todos los paquetes compartidos resuelven y exportan su API.
import test from "node:test";
import assert from "node:assert";

import * as shared from "../../packages/shared/src/index.js";
import * as ui from "../../packages/ui_compartida/src/index.js";
import * as pdf from "../../packages/pdf_templates/src/index.js";
import * as emails from "../../packages/emails/src/index.js";
import * as i18n from "../../packages/i18n/src/index.js";
import * as utils from "../../packages/utils/src/index.js";
import * as sdk from "../../packages/sdk-js/src/index.js";
import * as types from "../../packages/types/src/index.js";
import * as tools from "../../packages/tools/src/index.js";

test("shared: catalogo, precios, roles y validacion", () => {
  assert.equal(shared.CATALOGO.products.length, 11);
  assert.equal(shared.CATALOGO.delivery.length, 4);
  assert.ok(shared.ROLES.admin || shared.ROLES.titular);
  assert.equal(shared.puede("titular", "caja"), true);
  assert.equal(shared.puede("cliente", "caja"), false);

  const resumen = shared.calcularResumen([{ id: "combo-fruti", qty: 1, picor: "medio" }], shared.CATALOGO, "retiro");
  assert.equal(resumen.ok, true);
  assert.equal(resumen.total, 3.75);
  assert.equal(shared.validarPedido({ nombre: "Ana", telefono: "0991234567", items: [{ producto_id: "combo-gomi", cantidad: 1 }] }).ok, true);
});

test("ui_compartida: primitivos y layout", () => {
  assert.match(ui.kpi("Pedidos", 3), /kpi/);
  assert.match(ui.tarjeta("Titulo", "Texto", "meta", "ok"), /card/);
  assert.match(ui.tabla([{ a: 1 }], ["a"]), /<table/);
  assert.match(ui.alerta("error", "Fallo"), /alert-error/);
  const layout = ui.layoutPortal({ rol: "titular", label: "Titular", modulos: [{ id: "resumen", label: "Resumen" }] });
  assert.match(layout, /portal-side/);
  assert.match(layout, /Resumen/);
});

test("pdf_templates y emails generan HTML", () => {
  const pedido = {
    codigo: "WW-1",
    cliente_nombre: "Ana",
    fecha: "2026-11-23T10:00:00.000Z",
    items: [{ nombre: "Combo", cantidad: 2, precio: 2.5 }],
    subtotal: 5,
    envio: 0,
    total: 5
  };
  const ticket = pdf.ticketHtml(pedido);
  assert.match(ticket, /WW-1/);
  assert.match(ticket, /TOTAL/);
  const correo = emails.emailPedido(pedido);
  assert.match(correo.asunto, /WW-1/);
  assert.match(correo.html, /Pedido recibido/);
});

test("i18n: textos y traduccion por clave", () => {
  assert.equal(i18n.TEXTOS.marca, "Mr. WuauWuau");
  assert.equal(i18n.t("pedido.creado"), "Pedido creado");
  assert.equal(i18n.t("no.existe", "fallback"), "fallback");
});

test("utils y tools: formato, fechas y datos", () => {
  assert.equal(utils.money(2.5), "$2.50");
  assert.equal(utils.slug("Piña Enchilada"), "pina-enchilada");
  assert.equal(utils.telefonoValido("0991234567"), true);
  assert.equal(utils.telefonoValido("123"), false);

  const pagina = tools.paginado([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(pagina.items, [3, 4]);
  assert.equal(pagina.totalPaginas, 3);
  assert.deepEqual(tools.ordenarPor([{ n: 3 }, { n: 1 }, { n: 2 }], "n").map((x) => x.n), [1, 2, 3]);
  assert.deepEqual(Object.keys(tools.agruparPor([{ t: "a" }, { t: "b" }, { t: "a" }], "t")).sort(), ["a", "b"]);
  assert.equal(tools.sumarPor([{ v: 2 }, { v: 3 }], "v"), 5);
  assert.match(tools.csv([{ a: "x,y", b: 1 }], ["a", "b"]), /"x,y"/);
  assert.match(tools.fechaISO(new Date("2026-11-23T12:00:00Z")), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(tools.enRango("2026-11-23T10:00:00Z", "2026-11-01", "2026-11-30"), true);
});

test("sdk-js y types exponen su contrato", () => {
  const api = sdk.crearCliente({ base: "http://localhost" });
  ["health", "menu", "catalogo", "crearPedido", "seguimiento", "portal", "loginAdmin"].forEach((m) => {
    assert.equal(typeof api[m], "function", "falta " + m);
  });
  assert.ok(Array.isArray(types.ENTIDADES));
  assert.ok(types.ENTIDADES.includes("Pedido"));
});
