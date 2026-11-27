// Pruebas de enlaces firmados con caducidad.
"use strict";

process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";
process.env.ENLACE_SECRET = "test-enlace-secret-0123456789abcdef";
process.env.ENLACE_TTL_DIAS = "1";

const test = require("node:test");
const assert = require("node:assert");
const enlaces = require("../src/security/enlaces");

test("firma y verifica un enlace para el codigo correcto", () => {
  const token = enlaces.firmar({ codigo: "WW-1027" });
  assert.equal(enlaces.verificar(token, "WW-1027"), true);
  assert.equal(enlaces.verificar(token, "WW-9999"), false);
});

test("rechaza un enlace manipulado", () => {
  const token = enlaces.firmar({ codigo: "WW-1027" });
  const [payload, firma] = token.split(".");
  const otro = Buffer.from(JSON.stringify({ codigo: "WW-1027", exp: Date.now() + 1000, v: 1 })).toString("base64url");
  assert.equal(enlaces.verificar(otro + "." + firma, "WW-1027"), false);
  assert.equal(enlaces.verificar(payload + ".firmafalsa", "WW-1027"), false);
});

test("rechaza un enlace caducado", () => {
  const token = enlaces.firmar({ codigo: "WW-1027", exp: Date.now() - 1000 });
  assert.equal(enlaces.verificar(token, "WW-1027"), false);
  assert.ok(enlaces.expiracion(token) < Date.now());
});
