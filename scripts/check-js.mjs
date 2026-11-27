// Verifica sintaxis de todo el JavaScript del monorepo con `node --check`.
// Uso: node scripts/check-js.mjs
import { readdir } from "node:fs/promises";
import { join, extname, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)));
const IGNORAR = new Set(["node_modules", ".git", ".next", "dist", "build", "out", ".turbo", "coverage", "test-results", ".vercel", ".pgdata"]);

async function* recorrer(dir) {
  let entradas;
  try {
    entradas = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entradas) {
    if (IGNORAR.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* recorrer(p);
    else if ([".js", ".mjs", ".cjs"].includes(extname(e.name))) yield p;
  }
}

function chequear(archivo) {
  return new Promise((resolve) => {
    const hijo = spawn(process.execPath, ["--check", archivo], { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    hijo.stderr.on("data", (d) => (err += d.toString()));
    hijo.on("close", (code) => resolve({ archivo, code, err }));
  });
}

const archivos = [];
for await (const a of recorrer(RAIZ)) archivos.push(a);

if (archivos.length === 0) {
  console.error("No se encontraron archivos JavaScript.");
  process.exit(1);
}

let fallos = 0;
for (const a of archivos) {
  const r = await chequear(a);
  if (r.code !== 0) {
    fallos++;
    console.error(`\n[FALLO] ${relative(RAIZ, a)}\n${r.err}`);
  }
}

console.log(`\n${archivos.length - fallos}/${archivos.length} archivos JS correctos.`);
process.exit(fallos === 0 ? 0 : 1);
