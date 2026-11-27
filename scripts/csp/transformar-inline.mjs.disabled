import fs from "node:fs";
import path from "node:path";

const raiz = path.resolve("apps/web");
const salida = path.join(raiz, "public", "csp");
fs.mkdirSync(salida, { recursive: true });

function recorrer(dir) {
  const out = [];
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entrada.name);
    if (entrada.isDirectory()) out.push(...recorrer(p));
    else out.push(p);
  }
  return out;
}

function nombreBase(archivo) {
  return path
    .relative(raiz, archivo)
    .replace(/[\\/]/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-");
}

function reescribirUrls(css, archivoHtml) {
  const dir = path.dirname(archivoHtml);
  return css.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => {
    if (/^(https?:|data:|blob:|\/|#)/i.test(u)) return m;
    const resuelto = path.resolve(dir, u);
    const rel = path.relative(raiz, resuelto).replace(/\\/g, "/");
    return `url('/${rel}')`;
  });
}
function extraerHtml(archivo, html) {
  let n = 0;
  let css = 0;
  const base = nombreBase(archivo);

  html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (todo, attrs, contenido) => {
    if (!contenido.trim()) return todo;
    css += 1;
    const nombre = `${base}-style-${css}.css`;
    fs.writeFileSync(path.join(salida, nombre), reescribirUrls(contenido, archivo).trim() + "\n", "utf8");
    const media = /\bmedia=(["'])(.*?)\1/i.exec(attrs);
    return `<link rel="stylesheet" href="/public/csp/${nombre}"${media ? ` media="${media[2]}"` : ""}>`;
  });

  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (todo, attrs, contenido) => {
    if (/\bsrc\s*=/i.test(attrs)) return todo;
    if (!contenido.trim()) return todo;
    n += 1;
    const nombre = `${base}-script-${n}.js`;
    fs.writeFileSync(path.join(salida, nombre), reescribirUrls(contenido, archivo).trim() + "\n", "utf8");
    return `<script src="/public/csp/${nombre}"></script>`;
  });

  html = html
    .replace(/(?<!data-)\bstyle=(["'])/g, "data-style=$1")
    .replace(/onclick="event\.stopPropagation\(\);this\.classList\.toggle\('flipped'\)"/g, "data-flip")
    .replace(/onclick="this\.classList\.toggle\(\\?'flipped'\\?\)"/g, "data-flip")
    .replace(/onclick="window\.openLogin\(\)"/g, "data-login")
    .replace(/href="javascript:void\(0\)"/g, 'href="#"');

  if (!html.includes("/public/csp/csp-shim.js")) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>\n<script src="/public/csp/csp-shim.js"></script>`);
  }

  fs.writeFileSync(archivo, html, "utf8");
  return { scripts: n, styles: css };
}

const resumen = [];
for (const archivo of recorrer(raiz)) {
  if (!archivo.endsWith(".html")) continue;
  const html = fs.readFileSync(archivo, "utf8");
  const r = extraerHtml(archivo, html);
  if (r.scripts || r.styles) resumen.push({ archivo: path.relative(raiz, archivo), ...r });
}

let jsCambiados = 0;
for (const archivo of recorrer(raiz)) {
  if (!archivo.endsWith(".js")) continue;
  if (archivo.startsWith(salida)) continue;
  const original = fs.readFileSync(archivo, "utf8");
  let actual = original
    .replace(/(?<!data-)\bstyle=(["'])/g, "data-style=$1")
    .replace(/onclick="this\.classList\.toggle\(\\?'flipped'\\?\)"/g, "data-flip")
    .replace(/onclick="window\.openLogin\(\)"/g, "data-login")
    .replace(/href="javascript:void\(0\)"/g, 'href="#"');
  if (actual !== original) {
    fs.writeFileSync(archivo, actual, "utf8");
    jsCambiados += 1;
  }
}

console.log(JSON.stringify({ html: resumen, jsCambiados }, null, 2));

