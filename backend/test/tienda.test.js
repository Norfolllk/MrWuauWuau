// Tests de integracion de la tienda: config, agenda, pasarela mock,
// comprobantes y proteccion del panel.
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-tienda-test-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.NODE_ENV = "test";
process.env.DEMO_AUTH = "true";
process.env.ADMIN_TOKEN = "test-admin";
process.env.PAYMENT_PROVIDER = "mock";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";

const app = require("../src/app");

const PNG_1PX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

let servidor;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    servidor = app.listen(0, "127.0.0.1", () => {
      base = "http://127.0.0.1:" + servidor.address().port;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => servidor.close(resolve));
  fs.rmSync(DIR, { recursive: true, force: true });
});

async function json(ruta, opciones) {
  const res = await fetch(base + ruta, opciones);
  const cuerpo = await res.json().catch(() => ({}));
  return { status: res.status, cuerpo };
}

function post(ruta, body, headers = {}) {
  return json(ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body || {})
  });
}

function pedidoBase(extra = {}) {
  return {
    items: [{ id: "combo-fruti", qty: 1, picor: "medio" }],
    cliente: { nombre: "Ana Test", telefono: "0991234567" },
    entrega: { tipo: "retiro" },
    pago: { metodo: "whatsapp" },
    ...extra
  };
}

test("config de tienda expone pasarela, estados, metodos y zonas", async () => {
  const r = await json("/api/v1/tienda/config");
  assert.equal(r.status, 200);
  const c = r.cuerpo.data;
  assert.equal(c.pasarela.provider, "mock");
  assert.equal(c.pasarela.configurado, true);
  assert.ok(Array.isArray(c.estados) && c.estados.includes("en_preparacion"));
  assert.ok(Array.isArray(c.metodosPago) && c.metodosPago.includes("tarjeta"));
  assert.ok(Array.isArray(c.zonas) && c.zonas.length === 4);
  assert.ok(c.banco && typeof c.banco === "object");
});

test("el cliente no puede crear un pedido ya pagado", async () => {
  const r = await post("/api/v1/tienda/pedidos", pedidoBase({ pagado: true, pago: { metodo: "tarjeta" } }));
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.data.pedido.pagado, false);
  assert.equal(r.cuerpo.data.pedido.estado, "pendiente_pago");
});

test("flujo de pago mock: intento y confirmacion con tarjeta", async () => {
  const creado = await post("/api/v1/tienda/pedidos", pedidoBase({ pago: { metodo: "tarjeta" } }));
  assert.equal(creado.status, 201);
  const codigo = creado.cuerpo.data.pedido.codigo;
  const token = creado.cuerpo.data.pedido.token;
  const qs = "?token=" + encodeURIComponent(token);
  assert.ok(token, "el pedido debe incluir token");

  const sinToken = await post("/api/v1/tienda/pedidos/" + codigo + "/pagos/confirmar", {
    tarjeta: { numero: "4242424242424242", exp: "12/29", cvv: "123" }
  });
  assert.equal(sinToken.status, 403);

  const sinIntento = await post("/api/v1/tienda/pedidos/" + codigo + "/pagos/confirmar" + qs, {
    tarjeta: { numero: "4242424242424242", exp: "12/29", cvv: "123" }
  });
  assert.equal(sinIntento.status, 409);

  const intento = await post("/api/v1/tienda/pedidos/" + codigo + "/pagos/intento" + qs, {});
  assert.equal(intento.status, 200);
  assert.equal(intento.cuerpo.data.provider, "mock");
  assert.ok(intento.cuerpo.data.intentId);

  const malIntento = await post("/api/v1/tienda/pedidos/" + codigo + "/pagos/confirmar" + qs, {
    intentId: "otro-intento",
    tarjeta: { numero: "4242424242424242", exp: "12/29", cvv: "123" }
  });
  assert.equal(malIntento.status, 409);

  const pago = await post("/api/v1/tienda/pedidos/" + codigo + "/pagos/confirmar" + qs, {
    intentId: intento.cuerpo.data.intentId,
    tarjeta: { numero: "4242424242424242", exp: "12/29", cvv: "123" }
  });
  assert.equal(pago.status, 200);
  assert.equal(pago.cuerpo.data.pedido.pagado, true);
  assert.equal(pago.cuerpo.data.pedido.estado, "en_preparacion");
  assert.equal(pago.cuerpo.data.pedido.pago.tarjeta.marca, "Visa");
  assert.equal(pago.cuerpo.data.pedido.pago.tarjeta.last4, "4242");

  const estado = await json("/api/v1/tienda/pedidos/" + codigo + "/pagos/estado" + qs);
  assert.equal(estado.status, 200);
  assert.equal(estado.cuerpo.data.estadoPago, "pagado");
});

test("agenda crea una reserva con WhatsApp", async () => {
  const r = await post("/api/v1/tienda/agenda", {
    nombre: "Dani Test",
    telefono: "0995556677",
    fecha: "2026-12-31",
    horario: "16:00",
    tipo: "Cumpleanos",
    personas: 25,
    direccion: "La Carolina"
  });
  assert.equal(r.status, 201);
  assert.ok(r.cuerpo.data.reserva.id.startsWith("AG-"));
  assert.equal(r.cuerpo.data.reserva.fecha, "2026-12-31");
  assert.equal(r.cuerpo.data.reserva.personas, 25);
  assert.ok(r.cuerpo.data.whatsapp.includes("wa.me"));
});

test("agenda rechaza fechas invalidas", async () => {
  const r = await post("/api/v1/tienda/agenda", {
    nombre: "Dani Test",
    telefono: "0995556677",
    fecha: "2020-01-01"
  });
  assert.equal(r.status, 422);
  assert.equal(r.cuerpo.error.code, "fecha_invalida");
});

test("comprobante valida MIME y no expone dataUrl en la consulta publica", async () => {
  const creado = await post("/api/v1/tienda/pedidos", pedidoBase({ pago: { metodo: "transferencia" } }));
  const codigo = creado.cuerpo.data.pedido.codigo;
  const qs = "?token=" + encodeURIComponent(creado.cuerpo.data.pedido.token);

  const invalido = await post("/api/v1/tienda/pedidos/" + codigo + "/comprobante" + qs, {
    dataUrl: "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
    filename: "x.html"
  });
  assert.equal(invalido.status, 422);

  const valido = await post("/api/v1/tienda/pedidos/" + codigo + "/comprobante" + qs, {
    dataUrl: PNG_1PX,
    filename: "recibo.png",
    referencia: "TRX-1"
  });
  assert.equal(valido.status, 200);
  assert.equal(valido.cuerpo.data.pedido.estado, "comprobante_enviado");
  assert.equal(valido.cuerpo.data.pedido.comprobante.mime, "image/png");
  assert.equal(valido.cuerpo.data.pedido.comprobante.dataUrl, undefined);

  const publico = await json("/api/v1/tienda/pedidos/" + codigo + qs);
  assert.equal(publico.status, 200);
  assert.equal(publico.cuerpo.data.pedido.comprobante.dataUrl, undefined);

  const admin = await json("/api/v1/tienda/admin/pedidos/" + codigo, {
    headers: { "x-admin-token": "test-admin" }
  });
  assert.equal(admin.status, 200);
  assert.equal(admin.cuerpo.data.comprobante.dataUrl, PNG_1PX);
});

test("POS exige x-admin-token y cobra en efectivo", async () => {
  const venta = {
    items: [{ id: "combo-gomi", qty: 1, picor: "sin" }],
    cliente: { nombre: "Mostrador", telefono: "0000000000" },
    entrega: { tipo: "retiro" },
    pago: { metodo: "efectivo" }
  };

  const sinToken = await post("/api/v1/tienda/pos/ventas", venta);
  assert.equal(sinToken.status, 401);

  const malToken = await post("/api/v1/tienda/pos/ventas", venta, { "x-admin-token": "otro" });
  assert.equal(malToken.status, 401);

  const ok = await post("/api/v1/tienda/pos/ventas", venta, { "x-admin-token": "test-admin" });
  assert.equal(ok.status, 201);
  assert.equal(ok.cuerpo.data.pedido.pagado, true);
  assert.equal(ok.cuerpo.data.pedido.estado, "en_preparacion");
  assert.equal(ok.cuerpo.data.pedido.metodo_pago, "efectivo");
});

test("admin lista pedidos y cuenta reservas", async () => {
  const r = await json("/api/v1/tienda/admin/pedidos?limit=5", {
    headers: { "x-admin-token": "test-admin" }
  });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.cuerpo.data.pedidos));
  assert.ok(r.cuerpo.data.resumen.reservas >= 1);
});
