// Cifrado en reposo del estado (AES-256-GCM) para datos sensibles.
// La clave se toma de ENCRYPTION_KEY (32 bytes en base64/hex o passphrase).
// Sin clave, el estado queda en claro (solo desarrollo).
"use strict";

const crypto = require("node:crypto");
const config = require("../config");

function clave() {
  const raw = String(process.env.ENCRYPTION_KEY || config.crypto.key || "");
  if (!raw) return null;
  const base64 = Buffer.from(raw, "base64");
  if (base64.length === 32) return base64;
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

function estaCifrado(obj) {
  return Boolean(obj && typeof obj === "object" && obj.__cifrado === "aes-256-gcm");
}

function cifrarEstado(datos) {
  const k = clave();
  if (!k || estaCifrado(datos)) return datos;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", k, iv);
  const cuerpo = Buffer.concat([cipher.update(JSON.stringify(datos), "utf8"), cipher.final()]);
  return {
    __cifrado: "aes-256-gcm",
    v: 1,
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: cuerpo.toString("base64")
  };
}

function descifrarEstado(obj) {
  if (!estaCifrado(obj)) return obj;
  const k = clave();
  if (!k) throw new Error("ENCRYPTION_KEY es obligatorio para descifrar el estado.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", k, Buffer.from(obj.iv, "base64"));
  decipher.setAuthTag(Buffer.from(obj.tag, "base64"));
  const texto = Buffer.concat([decipher.update(Buffer.from(obj.data, "base64")), decipher.final()]).toString("utf8");
  return JSON.parse(texto);
}

module.exports = { cifrarEstado, descifrarEstado, estaCifrado };
