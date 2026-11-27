#!/usr/bin/env node
// Verifica cabeceras de seguridad basicas (ESM).
// Uso: node test/security/cabeceras.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const DIR_TMP = mkdtempSync(join(tmpdir(), "ww-sec-"));
const PUERTO = 4900 + Math.floor(Math.random() * 90);
const BASE = "http://127.0.0.1:" + PUERTO;

const hijo = spawn(process.execPath, [join(RAIZ, "backend", "src", "server.js")], {
  env: { ...process.env, NODE_ENV: "test", TLS_ENABLED: "false", PORT: String(PUERTO), USE_MEMORY: "true", LOG_LEVEL: "error", DATA_DIR: DIR_TMP },
  stdio: "ignore"
});

let fallos = 0;
const ok = (n, c, e = "") => { console.log(`${c ? "OK  " : "FALLO"} ${n}${e ? " - " + e : ""}`); if (!c) fallos++; };

try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(BASE + "/api/v1/health")).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const r = await fetch(BASE + "/api/v1/health");
  ok("x-content-type-options", r.headers.get("x-content-type-options") === "nosniff");
  ok("x-frame-options", r.headers.get("x-frame-options") === "SAMEORIGIN");
  ok("referrer-policy", Boolean(r.headers.get("referrer-policy")));
  ok("x-request-id", Boolean(r.headers.get("x-request-id")));
  ok("no x-powered-by", !r.headers.get("x-powered-by"));
  const csp = r.headers.get("content-security-policy") || "";
  ok("content-security-policy", Boolean(csp));
  ok("csp sin unsafe-inline", !csp.includes("unsafe-inline"), csp);
  ok("csp script-src-attr none", csp.includes("script-src-attr 'none'"), csp);
  ok("csp style-src-attr none", csp.includes("style-src-attr 'none'"), csp);
  ok("permissions-policy", Boolean(r.headers.get("permissions-policy")));
  ok("strict-transport-security", Boolean(r.headers.get("strict-transport-security")));

  const sinToken = await fetch(BASE + "/api/admin/resumen");
  ok("admin protegido", sinToken.status === 401, String(sinToken.status));

  const portalSinSesion = await fetch(BASE + "/api/public/portal/titular");
  ok("portal protegido", portalSinSesion.status === 401, String(portalSinSesion.status));

  console.log(`\n${fallos === 0 ? "Seguridad OK" : fallos + " fallos"}`);
} finally {
  hijo.kill();
  rmSync(DIR_TMP, { recursive: true, force: true });
}
process.exitCode = fallos === 0 ? 0 : 1;
