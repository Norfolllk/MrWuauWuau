// Enlaces publicos firmados y con caducidad (tracking y pagos).
"use strict";

const crypto = require("node:crypto");
const config = require("../config");

function ttlMs() {
  return Math.max(1, Number(config.enlaces.ttlDias) || 30) * 24 * 3600 * 1000;
}

function firmar({ codigo, exp } = {}) {
  if (!codigo) throw new Error("El codigo es obligatorio para firmar el enlace.");
  const expira = Number(exp) || Date.now() + ttlMs();
  const payload = Buffer.from(JSON.stringify({ codigo: String(codigo), exp: expira, v: 1 }), "utf8").toString("base64url");
  const firma = crypto.createHmac("sha256", config.enlaces.secreto).update(payload, "utf8").digest("base64url");
  return payload + "." + firma;
}

function verificar(token, codigo) {
  if (!token || !codigo) return false;
  const partes = String(token).split(".");
  if (partes.length !== 2) return false;
  const [payload, firma] = partes;
  const esperada = crypto.createHmac("sha256", config.enlaces.secreto).update(payload, "utf8").digest("base64url");
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const datos = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return String(datos.codigo) === String(codigo) && Number(datos.exp) > Date.now();
  } catch (e) {
    return false;
  }
}

function expiracion(token) {
  try {
    const datos = JSON.parse(Buffer.from(String(token).split(".")[0], "base64url").toString("utf8"));
    return Number(datos.exp) || 0;
  } catch (e) {
    return 0;
  }
}

module.exports = { firmar, verificar, expiracion };
