// Escanea el repositorio en busca de secretos evidentes (ESM).
// Uso: node scripts/ci/escanear-secretos.mjs  -> falla (exit 1) si encuentra algo.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const IGNORAR = new Set(["node_modules", ".git", ".next", "dist", "build", "out", ".vercel", ".pgdata", "test-results", "coverage"]);
const EXT = new Set([".js", ".cjs", ".mjs", ".json", ".yml", ".yaml", ".env", ".md", ".ps1"]);
const PATRONES = [
  { nombre: "AWS Access Key", re: /AKIA[0-9A-Z]{16}/ },
  { nombre: "Clave privada", re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { nombre: "Stripe live key", re: /sk_live_[0-9a-zA-Z]{24,}/ },
  { nombre: "JWT secreto hardcodeado", re: /JWT_SECRET\s*=\s*["'][^"']{16,}["']/ },
  { nombre: "Token de bot Telegram", re: /\d{8,10}:AA[0-9A-Za-z_-]{33}/ }
];

const hallazgos = [];
function escanear(dir) {
  for (const nombre of readdirSync(dir)) {
    if (IGNORAR.has(nombre)) continue;
    const p = join(dir, nombre);
    const st = statSync(p);
    if (st.isDirectory()) escanear(p);
    else if (EXT.has(extname(nombre)) || nombre.startsWith(".env")) {
      if (nombre === ".env.example" || nombre.endsWith(".example")) continue;
      if (p.includes("\\test\\") || p.includes("/test/")) continue; // fixtures de prueba
      const texto = readFileSync(p, "utf8");
      for (const { nombre: tipo, re } of PATRONES) {
        if (re.test(texto)) hallazgos.push({ archivo: p.replace(RAIZ, "."), tipo });
      }
    }
  }
}

escanear(RAIZ);
if (hallazgos.length) {
  console.error("Posibles secretos encontrados:");
  hallazgos.forEach((h) => console.error(`  ${h.tipo} -> ${h.archivo}`));
  process.exit(1);
}
console.log("Sin secretos evidentes.");
