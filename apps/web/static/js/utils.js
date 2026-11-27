/* UTILS — helpers mínimos (equivalente de src/utils/cn.ts y helpers del frontend) */
const MP = globalThis.MP ??= {};

MP.$ = (sel, root = document) => root.querySelector(sel);
MP.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];
MP.esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
MP.fmtMoney = (n) => "$" + Number(n).toLocaleString("es-CO", { minimumFractionDigits: 0 });
MP.today = () => new Date().toISOString().slice(0, 10);
MP.debug = (m) => console.debug("[mp] " + m);