// Pruebas de seguridad: cabeceras, JWT admin, bloqueo y politica de claves.
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-sec-test-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.NODE_ENV = "test";
process.env.DEMO_AUTH = "true";
process.env.ADMIN_TOKEN = "sec-admin";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";

const app = require("../src/app");
const auth = require("../src/modules/equipo/auth");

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

test("cabeceras de seguridad presentes", async () => {
  const r = await fetch(base + "/api/v1/health");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.ok(r.headers.get("referrer-policy"));
  assert.ok(r.headers.get("x-request-id"));
  assert.equal(r.headers.get("x-powered-by"), null);
  assert.ok(r.headers.get("strict-transport-security"));
});

test("un JWT de administrador accede al panel de la tienda sin x-admin-token", async () => {
  const login = await json("/api/auth/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "admin", password: "1234" })
  });
  assert.equal(login.status, 200);
  const token = login.cuerpo.access;

  const acceso = await json("/api/v1/tienda/admin/pedidos", {
    headers: { Authorization: "Bearer " + token }
  });
  assert.equal(acceso.status, 200);

  const malo = await json("/api/v1/tienda/admin/pedidos", {
    headers: { "x-admin-token": "incorrecto" }
  });
  assert.equal(malo.status, 401);
});

test("bloqueo tras 5 intentos fallidos de admin", async () => {
  for (let i = 0; i < 5; i += 1) {
    const r = await json("/api/auth/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario: "intruso", password: "mala" })
    });
    assert.equal(r.status, 401);
  }
  const bloqueado = await json("/api/auth/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "intruso", password: "mala" })
  });
  assert.equal(bloqueado.status, 401);
  assert.equal(bloqueado.cuerpo.error.code, "cuenta_bloqueada");
});


test("portales exigen sesion y respetan el rol", async () => {
  const sinSesion = await json("/api/public/portal/titular");
  assert.equal(sinSesion.status, 401);

  const malo = await json("/api/portal/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "incorrecta", rol: "titular" })
  });
  assert.equal(malo.status, 401);

  const login = await fetch(base + "/api/portal/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "wuau123", rol: "titular" })
  });
  assert.equal(login.status, 200);
  const cookie = String(login.headers.get("set-cookie") || "").split(";")[0];
  assert.ok(cookie.startsWith("ww_portal="));

  const propio = await json("/api/public/portal/titular", { headers: { Cookie: cookie } });
  assert.equal(propio.status, 200);

  const ajeno = await json("/api/public/portal/operaciones", { headers: { Cookie: cookie } });
  assert.equal(ajeno.status, 403);

  await fetch(base + "/api/portal/logout", { method: "POST", headers: { Cookie: cookie } });
  const cerrado = await json("/api/public/portal/titular", { headers: { Cookie: cookie } });
  assert.equal(cerrado.status, 401);
});

test("portales bloquean fuerza bruta tras 5 intentos", async () => {
  for (let i = 0; i < 5; i += 1) {
    const r = await json("/api/portal/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "incorrecta", rol: "cliente" })
    });
    assert.equal(r.status, 401);
  }
  const bloqueado = await json("/api/portal/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "wuau123", rol: "cliente" })
  });
  assert.equal(bloqueado.status, 401);
  assert.equal(bloqueado.cuerpo.error.code, "cuenta_bloqueada");
});

test("bloqueo de staff y politica de contrasena/PIN", () => {
  const creado = auth.crearUsuario({ nombre: "Staff Lock", pin: "2468" });
  assert.equal(creado.ok, true);

  for (let i = 0; i < 5; i += 1) {
    const r = auth.loginStaff({ nombre: "Staff Lock", pin: "0000" });
    assert.equal(r.ok, false);
  }
  const bloqueado = auth.loginStaff({ nombre: "Staff Lock", pin: "0000" });
  assert.equal(bloqueado.code, "cuenta_bloqueada");

  const debil = auth.crearUsuario({ nombre: "Debil", password: "corta" });
  assert.equal(debil.code, "password_debil");

  const pinMalo = auth.crearUsuario({ nombre: "Pin Malo", pin: "12" });
  assert.equal(pinMalo.code, "pin_invalido");
});
