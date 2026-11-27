// Layout de portal (ESM).
const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function layoutPortal({ rol, label, desc, accent, modulos, activo }) {
  if (accent) document.documentElement.style.setProperty("--accent", accent);
  const nav = (modulos || [])
    .map((m) => `<a href="#${esc(m.id)}" class="${m.id === activo ? "active" : ""}">${esc(m.label)}</a>`)
    .join("");
  return (
    '<aside class="portal-side">' +
    `<div class="portal-rol">${esc(rol)}</div><div class="portal-name">${esc(label)}</div>` +
    `<nav class="portal-nav">${nav}</nav>` +
    '<a class="portal-back" href="index.html">Todos los portales</a></aside>' +
    '<main class="portal-main">' +
    `<div class="portal-head"><div><h1>${esc(label)}</h1><p class="sub">${esc(desc || "")}</p></div>` +
    '<span class="pill">Solo lectura</span></div>' +
    '<div class="kpis" id="kpis"></div><div id="contenido"></div></main>'
  );
}
