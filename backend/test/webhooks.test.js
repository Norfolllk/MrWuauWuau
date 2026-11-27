// Pruebas de webhooks de pasarelas (Stripe firmado y Payphone).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-webhook-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.NODE_ENV = "test";
process.env.DEMO_AUTH = "true";
process.env.ADMIN_TOKEN = "webhook-admin";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.PAYMENT_PROVIDER = "mock";

const store = require("../src/db/store");
const pedidos = require("../src/modules/pedidos/pedidos");
const pagos = require("../src/modules/pedidos/pagos");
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

function crearPedido() {
  const r = pedidos.crear(
    {
      nombre: "Webhook Test",
      telefono: "0991234567",
      canal: "stand",
      tipo_entrega: "recoger",
      items: [{ producto_id: "combo-fruti", cantidad: 1, picor: "sin" }],
      pago: { metodo: "tarjeta" }
    },
    { interno: true }
  );
  assert.equal(r.ok, true);
  return r.pedido;
}

function firmar(raw) {
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", "whsec_test").update(t + "." + raw).digest("hex");
  return "t=" + t + ",v1=" + sig;
}

async function enviarStripe(raw, firma) {
  return fetch(base + "/api/v1/tienda/pagos/stripe/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": firma },
    body: raw
  });
}

test("la firma Stripe valida y rechaza manipulaciones", () => {
  const raw = '{"tipo":"x"}';
  const firma = firmar(raw);
  assert.equal(pagos.verificarFirmaStripe(raw, firma, "whsec_test"), true);
  assert.equal(pagos.verificarFirmaStripe(raw + "x", firma, "whsec_test"), false);
  assert.equal(pagos.verificarFirmaStripe(raw, firma, "otro"), false);
});

test("Stripe checkout.session.completed marca el pedido pagado e idempotente", async () => {
  const pedido = crearPedido();
  const evento = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_1",
        payment_intent: "pi_test_1",
        client_reference_id: pedido.id,
        metadata: { codigo: pedido.id }
      }
    }
  };
  const raw = JSON.stringify(evento);
  const res = await enviarStripe(raw, firmar(raw));
  const cuerpo = await res.json();
  assert.equal(res.status, 200);
  assert.equal(cuerpo.data.pedido, pedido.id);

  const p = pedidos.buscar(pedido.id);
  assert.equal(p.pagado, true);
  assert.equal(p.estado, "en_preparacion");
  assert.equal(p.pago.provider, "stripe");

  const movimientos = store.cargar().caja.movimientos.filter((m) => m.pedido_id === pedido.id && m.tipo === "ingreso");
  assert.equal(movimientos.length, 1);

  const res2 = await enviarStripe(raw, firmar(raw));
  const cuerpo2 = await res2.json();
  assert.equal(cuerpo2.data.ya_pagado, true);
  const movimientos2 = store.cargar().caja.movimientos.filter((m) => m.pedido_id === pedido.id && m.tipo === "ingreso");
  assert.equal(movimientos2.length, 1);
});

test("Stripe rechaza firma invalida y eventos desconocidos", async () => {
  const pedido = crearPedido();
  const raw = JSON.stringify({
    type: "checkout.session.completed",
    data: { object: { client_reference_id: pedido.id } }
  });
  const mal = await enviarStripe(raw, "t=1,v1=deadbeef");
  assert.equal(mal.status, 401);

  const ignorado = JSON.stringify({ type: "charge.refunded", data: { object: {} } });
  const res = await enviarStripe(ignorado, firmar(ignorado));
  assert.equal(res.status, 200);
  const cuerpo = await res.json();
  assert.equal(cuerpo.data.ignorado, "charge.refunded");
});

test("Payphone confirmar valida codigo y pedido", async () => {
  const sinCodigo = await fetch(base + "/api/v1/tienda/pagos/payphone/confirmar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: 123 })
  });
  assert.equal(sinCodigo.status, 422);

  const noExiste = await fetch(base + "/api/v1/tienda/pagos/payphone/confirmar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: 123, clientTransactionId: "WW-NO-EXISTE" })
  });
  assert.equal(noExiste.status, 404);
});
