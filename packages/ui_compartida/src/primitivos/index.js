// Primitivos de UI (ESM). Funciones puras que devuelven HTML.
const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const kpi = (label, value, sub) =>
  `<div class="kpi"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>`;

export const tarjeta = (titulo, texto, meta, estado) =>
  `<div class="card"><h3>${esc(titulo)}</h3><p>${esc(texto || "")}</p>` +
  `<div class="foot"><span>${esc(meta || "")}</span>${estado ? `<span class="tag">${esc(estado)}</span>` : ""}</div></div>`;

export function tabla(items, columnas) {
  if (!items || !items.length) return '<div class="empty">Sin registros.</div>';
  const cols = columnas || Object.keys(items[0]);
  return (
    '<div class="table-wrap"><table><thead><tr>' +
    cols.map((c) => `<th>${esc(c)}</th>`).join("") +
    "</tr></thead><tbody>" +
    items.map((it) => "<tr>" + cols.map((c) => `<td>${esc(it[c])}</td>`).join("") + "</tr>").join("") +
    "</tbody></table></div>"
  );
}

export const alerta = (tipo, texto) => `<div class="alert alert-${esc(tipo || "info")}">${esc(texto)}</div>`;
