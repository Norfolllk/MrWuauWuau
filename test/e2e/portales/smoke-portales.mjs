#!/usr/bin/env node
// Smoke de los 9 portales y las rutas publicas (ESM).
// Uso: node test/e2e/portales/smoke-portales.mjs
// Si no hay servidor en WW_BASE_URL, arranca uno propio en un puerto libre.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const RAIZ = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));
const ROLES = ["titular", "operaciones", "calidad", "marketing", "produccion", "proveedor", "afiliado", "colaborador", "cliente"];
const PAGINAS = ["/site/", "/site/galeria.html", "/site/catalogo.html", "/site/nosotros.html", "/tienda/", "/portales/", "/mobile/", "/panel/", "/login.html"];
const RECURSOS = ["/site/assets/data/historias.json", "/site/assets/css/galeria-historias.css", "/assets/pictures/historias/01.webp", "/assets/pictures/catalogo/CHELADA.webp", "/assets/pictures/contacto/distribuidores.webp"];

const DIR_TMP = mkdtempSync(join(tmpdir(), "ww-smoke-"));
let propio = null;
let base = process.env.WW_BASE_URL;

async function esperar(url, intentos = 30) {
  for (let i = 0; i < intentos; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {
      /* aun no */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

if (!base) {
  const puerto = 4300 + Math.floor(Math.random() * 400);
  base = "http://127.0.0.1:" + puerto;
  propio = spawn(process.execPath, [join(RAIZ, "backend", "src", "server.js")], {
    env: { ...process.env, NODE_ENV: "test", TLS_ENABLED: "false", PORT: String(puerto), USE_MEMORY: "true", DEMO_AUTH: "true", LOG_LEVEL: "error", DATA_DIR: DIR_TMP },
    stdio: "ignore"
  });
  if (!(await esperar(base + "/api/v1/health"))) {
    console.error("No se pudo arrancar el servidor de prueba.");
    propio.kill();
    rmSync(DIR_TMP, { recursive: true, force: true });
    process.exitCode = 1;
  }
}

let fallos = 0;
function ok(nombre, condicion, extra = "") {
  console.log(`${condicion ? "OK  " : "FALLO"} ${nombre}${extra ? " - " + extra : ""}`);
  if (!condicion) fallos++;
}

try {
  for (const pagina of PAGINAS) {
    const r = await fetch(base + pagina);
    ok("pagina " + pagina, r.ok, String(r.status));
  }

  for (const rol of ROLES) {
    const hub = await fetch(base + "/portales/portal-" + rol + ".html");
    ok("portal html " + rol, hub.ok, String(hub.status));

    const login = await fetch(base + "/api/portal/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "demo@mrwuauwuau.com", password: "wuau123", rol })
    });
    const cookie = String(login.headers.get("set-cookie") || "").split(";")[0];
    ok("portal login " + rol, login.ok, String(login.status));

    const api = await fetch(base + "/api/public/portal/" + rol, { headers: { Cookie: cookie } });
    const datos = api.ok ? await api.json() : {};
    ok("portal api " + rol, api.ok && Array.isArray(datos.kpis), (datos.kpis || []).length + " kpis");

    const mod = datos.modulos && datos.modulos[1];
    if (mod) {
      const rm = await fetch(base + "/api/public/portal/" + rol + "/" + mod, { headers: { Cookie: cookie } });
      ok("portal modulo " + rol + "/" + mod, rm.ok, String(rm.status));
    }
  }

  for (const recurso of RECURSOS) {
    const r = await fetch(base + recurso);
    ok("recurso " + recurso, r.ok, String(r.status));
  }
  const catalogo = await (await fetch(base + "/api/public/catalogo")).json();
  ok("catalogo productos", Array.isArray(catalogo.productos) && catalogo.productos.length >= 10, catalogo.productos.length + " productos");

  const menu = await (await fetch(base + "/api/v1/tienda/menu")).json();
  ok("menu tienda", menu.data && menu.data.products.length === 11);

  console.log(`\n${fallos === 0 ? "Smoke OK" : fallos + " fallos"}`);
} finally {
  if (propio) propio.kill();
  rmSync(DIR_TMP, { recursive: true, force: true });
}

process.exitCode = fallos === 0 ? 0 : 1;
