// Test de integracion: salud, menu, auth y pedido end-to-end (sin red externa).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-test-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.DEMO_AUTH = "true";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";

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
  fs.rmSync(DIR, { recursive: true, force: true });
});

async function json(ruta, opciones) {
  const res = await fetch(base + ruta, opciones);
  const cuerpo = await res.json();
  return { status: res.status, cuerpo };
}

test("GET /api/v1/health responde ok", async () => {
  const r = await json("/api/v1/health");
  assert.equal(r.status, 200);
  assert.equal(r.cuerpo.status, "ok");
  assert.ok(r.cuerpo.productos >= 11);
});

test("GET /api/v1/tienda/menu devuelve 11 productos", async () => {
  const r = await json("/api/v1/tienda/menu");
  assert.equal(r.status, 200);
  assert.equal(r.cuerpo.data.products.length, 11);
});

test("GET /api/public/catalogo mapea tipo combo/individual", async () => {
  const r = await json("/api/public/catalogo");
  assert.equal(r.status, 200);
  const tipos = new Set(r.cuerpo.productos.map((p) => p.tipo));
  assert.ok(tipos.has("combo"));
  assert.ok(tipos.has("individual"));
});

test("POST /api/auth/admin con credenciales demo devuelve tokens", async () => {
  const r = await json("/api/auth/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "admin", password: "1234" })
  });
  assert.equal(r.status, 200);
  assert.ok(r.cuerpo.access);
  assert.ok(r.cuerpo.refresh);
  assert.equal(r.cuerpo.usuario.rol, "admin");
});

test("admin sin token es rechazado", async () => {
  const r = await json("/api/admin/resumen");
  assert.equal(r.status, 401);
});

test("flujo completo: login, resumen, crear pedido y verlo", async () => {
  const login = await json("/api/auth/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "admin", password: "1234" })
  });
  const token = login.cuerpo.access;

  const resumen = await json("/api/admin/resumen", { headers: { Authorization: "Bearer " + token } });
  assert.equal(resumen.status, 200);
  assert.ok(resumen.cuerpo.pedidos);
  assert.ok(Array.isArray(resumen.cuerpo.stock_bajo));

  const nuevo = await json("/api/admin/pedidos", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({
      nombre: "Cliente Test",
      telefono: "0991234567",
      canal: "stand",
      tipo_entrega: "recoger",
      items: [{ producto_id: "combo-fruti", cantidad: 2, picor: "medio" }]
    })
  });
  assert.equal(nuevo.status, 201);
  assert.equal(nuevo.cuerpo.total, 7.5);

  const detalle = await json("/api/admin/pedidos/" + nuevo.cuerpo.id, { headers: { Authorization: "Bearer " + token } });
  assert.equal(detalle.status, 200);
  assert.equal(detalle.cuerpo.cliente_nombre, "Cliente Test");
});

test("pedido publico rechaza telefono invalido", async () => {
  const r = await json("/api/public/pedidos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: "Ana", telefono: "123", tipo_entrega: "recoger", items: [{ producto_id: "combo-gomi", cantidad: 1, picor: "sin" }] })
  });
  assert.equal(r.status, 422);
  assert.equal(r.cuerpo.error, "telefono_invalido");
});

test("portales: resumen y modulo por rol", async () => {
  const sinSesion = await json("/api/public/portal/titular");
  assert.equal(sinSesion.status, 401);

  const login = await fetch(base + "/api/portal/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "wuau123", rol: "titular" })
  });
  assert.equal(login.status, 200);
  const cookie = String(login.headers.get("set-cookie") || "").split(";")[0];

  const r = await json("/api/public/portal/titular", { headers: { Cookie: cookie } });
  assert.equal(r.status, 200);
  assert.equal(r.cuerpo.rol, "titular");
  assert.ok(Array.isArray(r.cuerpo.kpis));

  const mod = await json("/api/public/portal/titular/pedidos", { headers: { Cookie: cookie } });
  assert.equal(mod.status, 200);
  assert.ok(Array.isArray(mod.cuerpo.items));

  const prohibido = await json("/api/public/portal/calidad/personal", { headers: { Cookie: cookie } });
  assert.equal(prohibido.status, 403);
});

test("staff: login con PIN y pedidos de hoy", async () => {
  const login = await json("/api/auth/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: "Staff Prueba", pin: "7391" })
  });
  assert.equal(login.status, 200);
  const token = login.cuerpo.access;

  const pedidos = await json("/api/staff/pedidos-hoy", { headers: { Authorization: "Bearer " + token } });
  assert.equal(pedidos.status, 200);
  assert.ok(Array.isArray(pedidos.cuerpo.pedidos));

  const turno = await json("/api/staff/turno", { headers: { Authorization: "Bearer " + token } });
  assert.equal(turno.status, 200);
  assert.ok("efectivo_cobrado" in turno.cuerpo);
});
