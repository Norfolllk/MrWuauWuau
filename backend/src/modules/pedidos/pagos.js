// Pasarelas de pago de la tienda (CommonJS).
//   mock     : demo local (sin cobro). Bloqueado en produccion.
//   stripe   : Stripe Checkout Sessions (STRIPE_SECRET_KEY).
//   payphone : Payphone Ecuador, Prepare + Confirm (PAYPHONE_TOKEN).
//   off      : deshabilita el pago con tarjeta.
//
// Contrato:
//   crearCheckout(pedido)  -> { provider, intentId, checkoutUrl }
//   consultarPago(intento) -> { pagado, estado, marca, last4, referencia }
"use strict";

const crypto = require("node:crypto");
const config = require("../../config");
const enlaces = require("../../security/enlaces");

const PROVEEDORES = ["mock", "stripe", "payphone", "off"];

class PagoError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "PagoError";
    this.status = status;
    this.code = code;
  }
}

function nombreProveedor() {
  // Se lee en cada llamada para permitir cambiar de pasarela sin reiniciar.
  const valor = String(process.env.PAYMENT_PROVIDER || config.tienda.provider || "mock").toLowerCase();
  return PROVEEDORES.includes(valor) ? valor : "mock";
}

function estadoPasarela() {
  const provider = nombreProveedor();
  const base = {
    mock: { provider, etiqueta: "Demo", configurado: true, checkoutExterno: false },
    stripe: {
      provider,
      etiqueta: "Stripe",
      configurado: Boolean(process.env.STRIPE_SECRET_KEY),
      checkoutExterno: true
    },
    payphone: {
      provider,
      etiqueta: "Payphone",
      configurado: Boolean(process.env.PAYPHONE_TOKEN),
      checkoutExterno: true
    },
    off: { provider, etiqueta: "Deshabilitado", configurado: false, checkoutExterno: false }
  }[provider];

  // En produccion el modo demo nunca se presenta como pasarela configurada.
  if (provider === "mock" && config.esProduccion) {
    return { ...base, configurado: false, bloqueado: true };
  }
  return { ...base, bloqueado: false };
}

function urlPublica() {
  const base = String(config.tienda.publicUrl || "").replace(/\/+$/, "");
  if (base) return base;
  return "http://localhost:" + config.puerto;
}

function errorProveedor(provider, detalle) {
  return new PagoError(
    502,
    "pasarela_error",
    "La pasarela " + provider + " rechazo la operacion: " + (detalle || "sin detalle")
  );
}

/* ------------------------------ Stripe ------------------------------ */

async function stripeCrearCheckout(pedido) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new PagoError(503, "pasarela_no_configurada", "Falta STRIPE_SECRET_KEY.");

  const base = urlPublica();
  const codigo = encodeURIComponent(pedido.id);
  const token = encodeURIComponent(enlaces.firmar({ codigo: pedido.id }));
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", base + "/tienda/carrito/?pago=ok&provider=stripe&codigo=" + codigo + "&token=" + token);
  params.set("cancel_url", base + "/tienda/carrito/?pago=cancel&provider=stripe&codigo=" + codigo + "&token=" + token);
  params.set("client_reference_id", pedido.id);
  params.set("metadata[codigo]", pedido.id);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", String(pedido.moneda || "USD").toLowerCase());
  params.set("line_items[0][price_data][unit_amount]", String(Math.round(Number(pedido.total || 0) * 100)));
  params.set("line_items[0][price_data][product_data][name]", "Pedido " + pedido.id + " - Mr. WuauWuau");

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    throw errorProveedor("Stripe", (data.error && data.error.message) || "HTTP " + res.status);
  }
  return { provider: "stripe", intentId: data.id, checkoutUrl: data.url };
}

async function stripeConsultar(intento) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new PagoError(503, "pasarela_no_configurada", "Falta STRIPE_SECRET_KEY.");

  const res = await fetch(
    "https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(intento.intentId),
    { headers: { Authorization: "Bearer " + key } }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw errorProveedor("Stripe", (data.error && data.error.message) || "HTTP " + res.status);

  const pagado = data.payment_status === "paid";
  return {
    pagado,
    estado: data.payment_status || data.status || "desconocido",
    marca: "Stripe",
    last4: null,
    referencia: data.payment_intent ? String(data.payment_intent) : data.id
  };
}

/* ----------------------------- Payphone ----------------------------- */

async function payphoneCrearCheckout(pedido) {
  const token = process.env.PAYPHONE_TOKEN;
  if (!token) throw new PagoError(503, "pasarela_no_configurada", "Falta PAYPHONE_TOKEN.");

  const base = urlPublica();
  const tokenEnlace = encodeURIComponent(enlaces.firmar({ codigo: pedido.id }));
  const monto = Math.round(Number(pedido.total || 0) * 100);
  const cuerpo = {
    amount: monto,
    amountWithoutTax: monto,
    amountWithTax: 0,
    tax: 0,
    service: 0,
    tip: 0,
    currency: "USD",
    clientTransactionId: pedido.id,
    reference: "Pedido " + pedido.id + " - Mr. WuauWuau",
    responseUrl: base + "/tienda/carrito/?pago=ok&provider=payphone&codigo=" + encodeURIComponent(pedido.id) + "&token=" + tokenEnlace,
    cancellationUrl: base + "/tienda/carrito/?pago=cancel&provider=payphone&codigo=" + encodeURIComponent(pedido.id) + "&token=" + tokenEnlace
  };

  const res = await fetch("https://pay.payphonetodoesposible.com/api/button/Prepare", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(cuerpo)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !(data.paymentId || data.payWithPayPhone)) {
    throw errorProveedor("Payphone", data.message || "HTTP " + res.status);
  }

  return {
    provider: "payphone",
    intentId: String(data.paymentId != null ? data.paymentId : data.payWithPayPhone),
    checkoutUrl: data.payWithPayPhone || data.paymentUrl || null
  };
}

async function payphoneConsultar(intento) {
  const token = process.env.PAYPHONE_TOKEN;
  if (!token) throw new PagoError(503, "pasarela_no_configurada", "Falta PAYPHONE_TOKEN.");

  const id = Number(intento.intentId);
  if (!Number.isFinite(id)) {
    throw new PagoError(502, "pasarela_error", "Payphone devolvio un identificador no numerico.");
  }

  const res = await fetch("https://pay.payphonetodoesposible.com/api/button/V2/Confirm", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ id, clientTxId: intento.codigo || intento.pedidoId || "" })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw errorProveedor("Payphone", data.message || "HTTP " + res.status);

  const aprobado = Number(data.statusCode) === 3;
  return {
    pagado: aprobado,
    estado: aprobado ? "aprobado" : String(data.statusCode != null ? data.statusCode : "pendiente"),
    marca: data.cardBrand ? String(data.cardBrand) : "Payphone",
    last4: null,
    referencia: data.transactionId ? String(data.transactionId) : String(intento.intentId)
  };
}

/* ------------------------------- API -------------------------------- */

async function crearCheckout(pedido) {
  const provider = nombreProveedor();
  const estado = estadoPasarela();

  if (provider === "off") {
    throw new PagoError(409, "pago_tarjeta_deshabilitado", "El pago con tarjeta esta deshabilitado.");
  }
  if (provider === "mock") {
    if (config.esProduccion) {
      throw new PagoError(
        503,
        "pasarela_no_configurada",
        "El modo demo no esta disponible en produccion. Configura STRIPE_SECRET_KEY o PAYPHONE_TOKEN."
      );
    }
    return { provider: "mock", intentId: null, checkoutUrl: null };
  }
  if (!estado.configurado) {
    throw new PagoError(
      503,
      "pasarela_no_configurada",
      "La pasarela " + provider + " no tiene credenciales configuradas."
    );
  }
  return provider === "stripe" ? stripeCrearCheckout(pedido) : payphoneCrearCheckout(pedido);
}

async function consultarPago(intento) {
  const provider = intento.provider;
  if (provider === "mock") {
    const pagado = intento.estado === "aprobado" || intento.estado === "succeeded" || intento.estado === "pagado";
    return { pagado, estado: intento.estado || "pendiente", marca: "Demo", last4: null };
  }
  if (provider === "stripe") return stripeConsultar(intento);
  if (provider === "payphone") return payphoneConsultar(intento);
  throw new PagoError(409, "proveedor_desconocido", "Proveedor de pago desconocido: " + provider);
}

// Verifica la firma de Stripe (cabecera stripe-signature: t=...,v1=...).
function verificarFirmaStripe(cuerpoCrudo, cabecera, secreto, toleranciaSeg = 300) {
  if (!secreto || !cabecera) return false;
  const partes = String(cabecera).split(",").map((s) => s.trim());
  const t = (partes.find((p) => p.startsWith("t=")) || "").slice(2);
  const firmas = partes.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !firmas.length || !Number.isFinite(Number(t))) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(t)) > toleranciaSeg) return false;
  const esperada = crypto
    .createHmac("sha256", secreto)
    .update(t + "." + String(cuerpoCrudo || ""), "utf8")
    .digest("hex");
  const bufEsperada = Buffer.from(esperada);
  return firmas.some((firma) => {
    const buf = Buffer.from(firma);
    return buf.length === bufEsperada.length && crypto.timingSafeEqual(buf, bufEsperada);
  });
}

module.exports = {
  PagoError,
  PROVEEDORES,
  nombreProveedor,
  estadoPasarela,
  crearCheckout,
  consultarPago,
  verificarFirmaStripe
};
