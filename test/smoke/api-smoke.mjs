#!/usr/bin/env node
// Smoke del API: health, menu, autenticacion y un pedido (ESM).
// Uso: node test/smoke/api-smoke.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const DIR_TMP = mkdtempSync(join(tmpdir(), "ww-api-smoke-"));
const PUERTO = 4700 + Math.floor(Math.random() * 200);
const BASE = "http://127.0.0.1:" + PUERTO;

const hijo = spawn(process.execPath, [join(RAIZ, "backend", "src", "server.js")], {
  env: { ...process.env, NODE_ENV: "test", TLS_ENABLED: "false", PORT: String(PUERTO), USE_MEMORY: "true", DEMO_AUTH: "true", LOG_LEVEL: "error", DATA_DIR: DIR_TMP },
  stdio: "ignore"
});

let fallos = 0;
const ok = (n, c, e = "") => { console.log(`${c ? "OK  " : "FALLO"} ${n}${e ? " - " + e : ""}`); if (!c) fallos++; };
const json = async (ruta, opciones) => {
  const r = await fetch(BASE + ruta, opciones);
  return { status: r.status, cuerpo: await r.json().catch(() => null) };
};

try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(BASE + "/api/v1/health")).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }

  const h = await json("/api/v1/health");
  ok("health", h.status === 200 && h.cuerpo.status === "ok");

  const m = await json("/api/v1/tienda/menu");
  ok("menu", m.status === 200 && m.cuerpo.data.products.length === 11);

  const login = await json("/api/auth/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "admin", password: "1234" })
  });
  ok("login admin", login.status === 200 && Boolean(login.cuerpo.access));

  const r = await json("/api/admin/resumen", { headers: { Authorization: "Bearer " + login.cuerpo.access } });
  ok("resumen admin", r.status === 200 && Boolean(r.cuerpo.pedidos));

  const p = await json("/api/public/pedidos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: "Smoke Test", telefono: "0999999999", tipo_entrega: "recoger", items: [{ producto_id: "combo-gomi", cantidad: 1, picor: "sin" }] })
  });
  ok("crear pedido", p.status === 201 && Boolean(p.cuerpo.id), p.cuerpo && p.cuerpo.id);

  console.log(`\n${fallos === 0 ? "Smoke API OK" : fallos + " fallos"}`);
} finally {
  hijo.kill();
  rmSync(DIR_TMP, { recursive: true, force: true });
}
process.exitCode = fallos === 0 ? 0 : 1;
