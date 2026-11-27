// @mrwuau/utils - utilidades compartidas (ESM).
export const money = (n) => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);
export const slug = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const telefonoValido = (t) => /^\d{9,10}$/.test(String(t || "").replace(/\s+/g, ""));
export function hoy() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
export const rangoFechas = (desde, hasta) => ({ desde: desde || hoy(), hasta: hasta || hoy() });
