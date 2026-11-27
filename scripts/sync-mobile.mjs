// Sincroniza los assets del sitio hacia el portal movil (ESM).
// Uso: node scripts/sync-mobile.mjs
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(RAIZ, "apps", "web", "public", "site", "assets", "img");
const DST = join(RAIZ, "apps", "web", "public", "mobile", "assets", "img");

if (!existsSync(SRC)) {
  console.error("No existe " + SRC);
  process.exit(1);
}
mkdirSync(DST, { recursive: true });
cpSync(SRC, DST, { recursive: true });
console.log("Assets copiados a " + DST);
