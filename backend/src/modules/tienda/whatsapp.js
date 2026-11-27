// Notificaciones por WhatsApp Business Cloud API (Meta Graph).
// Si no hay credenciales, la tienda sigue funcionando con el link wa.me.
"use strict";

const crypto = require("node:crypto");
const config = require("../../config");

const GRAPH = "https://graph.facebook.com/v20.0";

function igualSeguro(a, b) {
  const ba = Buffer.from(String(a == null ? "" : a));
  const bb = Buffer.from(String(b == null ? "" : b));
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function estadoWhatsApp() {
  return {
    apiConfigurada: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID),
    numero: process.env.WHATSAPP_NUMBER || config.tienda.whatsapp || "593985363375",
    negocio:
      process.env.WHATSAPP_BUSINESS_TO || process.env.WHATSAPP_NUMBER || config.tienda.whatsapp || "593985363375",
    verifyTokenConfigurado: Boolean(process.env.WHATSAPP_VERIFY_TOKEN)
  };
}

async function notificarNegocio(texto) {
  const estado = estadoWhatsApp();
  if (!estado.apiConfigurada) {
    return { enviado: false, motivo: "no_configurado" };
  }

  const res = await fetch(GRAPH + "/" + process.env.WHATSAPP_PHONE_ID + "/messages", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.WHATSAPP_TOKEN,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: estado.negocio,
      type: "text",
      text: { preview_url: false, body: String(texto || "").slice(0, 3900) }
    })
  });

  if (!res.ok) {
    const detalle = await res.text().catch(() => "");
    return { enviado: false, motivo: "error_api", status: res.status, detalle: detalle.slice(0, 300) };
  }
  return { enviado: true };
}

function verificarWebhook(query) {
  const modo = query && query["hub.mode"];
  const token = query && query["hub.verify_token"];
  const esperado = process.env.WHATSAPP_VERIFY_TOKEN;
  return modo === "subscribe" && Boolean(esperado) && igualSeguro(token, esperado);
}

// Verifica X-Hub-Signature-256 (sha256=...) cuando se captura el cuerpo crudo.
function verificarFirma(cuerpoCrudo, firma) {
  const secreto = process.env.WHATSAPP_APP_SECRET;
  if (!secreto) return true; // sin secreto no se puede verificar; no se bloquea
  const recibida = String(firma || "").trim();
  if (!recibida.startsWith("sha256=")) return false;
  const esperada = "sha256=" + crypto.createHmac("sha256", secreto).update(String(cuerpoCrudo || ""), "utf8").digest("hex");
  return igualSeguro(recibida, esperada);
}

module.exports = { estadoWhatsApp, notificarNegocio, verificarWebhook, verificarFirma, igualSeguro };
