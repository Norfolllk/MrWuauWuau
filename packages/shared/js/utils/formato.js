// Formato compartido (ESM).
export const money = (n) => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);

export const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function fecha(iso, opciones) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("es-EC", opciones || { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return String(iso);
  }
}

export function hoy() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
