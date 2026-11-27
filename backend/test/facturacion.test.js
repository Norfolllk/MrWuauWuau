// Pruebas de facturacion electronica (modo dev simulado).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-factura-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.NODE_ENV = "test";
process.env.DEMO_AUTH = "true";
process.env.ADMIN_TOKEN = "fact-admin";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";
process.env.SRI_WS_ENABLED = "false";

const store = require("../src/db/store");
const pedidos = require("../src/modules/pedidos/pedidos");
const facturacion = require("../src/modules/facturacion");
const { generarClaveAcceso, validarClaveAcceso } = require("../src/modules/facturacion/clave-acceso");
const { construirFacturaXml } = require("../src/modules/facturacion/xml");
const { sobreRecepcion, extraerTag } = require("../src/modules/facturacion/sri");
const app = require("../src/app");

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
  try {
    fs.rmSync(DIR, { recursive: true, force: true });
  } catch (e) {
    /* noop */
  }
});

async function json(ruta, opciones) {
  const r = await fetch(base + ruta, opciones);
  const cuerpo = await r.json().catch(() => ({}));
  return { status: r.status, cuerpo };
}

function crearPedido() {
  return pedidos.crear(
    {
      nombre: "Factura Test",
      telefono: "0991234567",
      canal: "stand",
      tipo_entrega: "recoger",
      items: [{ producto_id: "combo-fruti", cantidad: 1, picor: "sin" }],
      pago: { metodo: "tarjeta" },
      pagado: true
    },
    { interno: true }
  );
}

test("la clave de acceso tiene 49 digitos y digito verificador valido", () => {
  const clave = generarClaveAcceso({
    fecha: new Date("2026-11-23T12:00:00Z"),
    ruc: "1790012345001",
    ambiente: "1",
    serie: "001001",
    secuencial: "12",
    codigoNumerico: "12345678"
  });
  assert.match(clave, /^\d{49}$/);
  assert.equal(validarClaveAcceso(clave), true);
  assert.equal(validarClaveAcceso(clave.slice(0, 48) + (Number(clave[48]) + 1) % 10), false);
});

test("el XML de factura incluye clave, RUC y totales", () => {
  const pedido = {
    id: "WW-XML",
    fecha: "2026-11-23T12:00:00.000Z",
    cliente: { nombre: "Ana", email: "ana@example.com", telefono: "0991234567" },
    items: [{ id: "combo-fruti", nombre: "Fruti Chelada", cantidad: 1, precio_unitario: 3.5 }],
    subtotal: 3.5,
    envio: 0,
    descuento: 0,
    total: 4.03
  };
  const factura = { clave_acceso: "1".repeat(49), ruc: "1790012345001", razon_social: "Mr. WuauWuau", secuencial: "000000001", ambiente: "1" };
  const xml = construirFacturaXml({ pedido, factura, config: { ruc: factura.ruc, razonSocial: factura.razon_social, iva: 15 } });
  assert.match(xml, /<factura id="comprobante" version="1.1.0">/);
  assert.match(xml, /<claveAcceso>111/);
  assert.match(xml, /<ruc>1790012345001<\/ruc>/);
  assert.match(xml, /<importeTotal>/);
  assert.match(xml, /<detalle>/);
});

test("el sobre SOAP de recepcion contiene el XML en base64", () => {
  const sobre = sobreRecepcion("<factura/>");
  assert.match(sobre, /validarComprobante/);
  assert.match(sobre, new RegExp(Buffer.from("<factura/>").toString("base64").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(extraerTag("<a><estado>RECIBIDA</estado></a>", "estado"), "RECIBIDA");
});

test("emitir en modo dev crea factura simulada e idempotente", async () => {
  const r = crearPedido();
  assert.equal(r.ok, true);
  const f = await facturacion.emitir(r.pedido.id);
  assert.match(f.clave_acceso, /^\d{49}$/);
  assert.equal(validarClaveAcceso(f.clave_acceso), true);
  assert.equal(f.estado, "dev_simulada");
  assert.ok(f.autorizacion.startsWith("DEV-"));
  assert.match(f.xml, /<factura/);
  assert.equal(facturacion.obtener(f.clave_acceso).pedido_id, r.pedido.id);

  const otra = await facturacion.emitir(r.pedido.id);
  assert.equal(otra.clave_acceso, f.clave_acceso);
  assert.equal(facturacion.listar({ pedido: r.pedido.id }).length, 1);
});

test("anular marca la factura como anulada", async () => {
  const r = crearPedido();
  const f = await facturacion.emitir(r.pedido.id);
  const anulada = facturacion.anular(f.clave_acceso, "Prueba");
  assert.equal(anulada.estado, "anulada");
  assert.equal(anulada.motivo_anulacion, "Prueba");
});

test("API: estado protegido y emision con x-admin-token", async () => {
  const sinToken = await json("/api/v1/facturacion/estado");
  assert.equal(sinToken.status, 401);

  const estado = await json("/api/v1/facturacion/estado", { headers: { "x-admin-token": "fact-admin" } });
  assert.equal(estado.status, 200);
  assert.equal(estado.cuerpo.data.modo, "dev");

  const r = crearPedido();
  const emision = await json("/api/v1/facturacion/pedidos/" + r.pedido.id, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-token": "fact-admin" },
    body: "{}"
  });
  assert.equal(emision.status, 201);
  assert.match(emision.cuerpo.data.clave_acceso, /^\d{49}$/);

  const ride = await fetch(base + "/api/v1/facturacion/facturas/" + emision.cuerpo.data.clave_acceso + "/ride", {
    headers: { "x-admin-token": "fact-admin" }
  });
  assert.equal(ride.status, 200);
  assert.match(await ride.text(), /Mr\. WuauWuau/);
});
