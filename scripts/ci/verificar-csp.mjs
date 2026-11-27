#!/usr/bin/env node
// Comprueba que no queden scripts/estilos inline, atributos style ni unsafe-inline.
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.resolve("apps/web");
const problemas = [];

function recorrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) recorrer(p);
    else revisar(p);
  }
}

function revisar(p) {
  if (!/\.(html|js|css)$/.test(p)) return;
  const rel = path.relative(RAIZ, p);
  const t = fs.readFileSync(p, "utf8");
  if (p.endsWith(".html")) {
    if (/<script(?![^>]*\bsrc=)/i.test(t)) problemas.push(`${rel}: script inline`);
    if (/<style\b/i.test(t)) problemas.push(`${rel}: bloque style`);
    if (/(?<!data-)\bstyle=/i.test(t)) problemas.push(`${rel}: atributo style`);
    if (/\bon(click|change|input|submit|load|error|mouseover|mouseout|keydown|keyup|focus|blur)=/i.test(t)) problemas.push(`${rel}: manejador inline`);
  }
  if (p.endsWith(".js") && /(?<!data-)\bstyle=(["'])/.test(t)) problemas.push(`${rel}: style en plantilla JS`);
  if (p.endsWith(".css") && /@import\s+url\(\s*["']?data:/i.test(t)) problemas.push(`${rel}: import inline`);
}

recorrer(RAIZ);

for (const archivo of ["backend/src/app.js", "apps/web/nginx.conf", "infra/nginx/default.conf", "infra/k8s/base/web-nginx-configmap.yaml", "vercel.json"]) {
  if (!fs.existsSync(archivo)) continue;
  const t = fs.readFileSync(archivo, "utf8");
  if (t.includes("unsafe-inline")) problemas.push(`${archivo}: unsafe-inline`);
}

if (problemas.length) {
  console.error(problemas.join("\n"));
  process.exitCode = 1;
} else {
  console.log("CSP OK: sin inline, sin style y sin unsafe-inline.");
}
