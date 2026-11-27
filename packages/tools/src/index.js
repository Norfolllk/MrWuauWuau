// @mrwuau/tools - utilidades de datos sin dependencias (ESM).

// Pagina una lista y devuelve metadatos de navegacion.
export function paginado(items, pagina = 1, tamano = 20) {
  const lista = Array.isArray(items) ? items : [];
  const total = lista.length;
  const size = Math.max(1, Math.trunc(Number(tamano) || 20));
  const totalPaginas = Math.max(1, Math.ceil(total / size));
  const page = Math.min(totalPaginas, Math.max(1, Math.trunc(Number(pagina) || 1)));
  const inicio = (page - 1) * size;
  return {
    items: lista.slice(inicio, inicio + size),
    total,
    pagina: page,
    tamano: size,
    totalPaginas,
    hayAnterior: page > 1,
    haySiguiente: page < totalPaginas
  };
}

// Ordena por una llave (propiedad o funcion) sin mutar el arreglo.
export function ordenarPor(items, llave, direccion = "asc") {
  const fn = typeof llave === "function" ? llave : (x) => x && x[llave];
  const signo = direccion === "desc" ? -1 : 1;
  return (Array.isArray(items) ? items.slice() : []).sort((a, b) => {
    const va = fn(a);
    const vb = fn(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * signo;
    return String(va).localeCompare(String(vb), "es") * signo;
  });
}

// Agrupa en un objeto indexado por la llave.
export function agruparPor(items, llave) {
  const fn = typeof llave === "function" ? llave : (x) => x && x[llave];
  return (Array.isArray(items) ? items : []).reduce((acc, item) => {
    const k = String(fn(item) == null ? "" : fn(item));
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {});
}

// Suma un campo numerico (o el resultado de una funcion).
export function sumarPor(items, llave) {
  const fn = typeof llave === "function" ? llave : (x) => x && x[llave];
  return (Array.isArray(items) ? items : []).reduce((s, item) => s + (Number(fn(item)) || 0), 0);
}

// Convierte filas a CSV (escapa comillas, comas y saltos de linea).
export function csv(rows, columnas) {
  const lista = Array.isArray(rows) ? rows : [];
  const cols = columnas || (lista[0] ? Object.keys(lista[0]) : []);
  const celda = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [cols.join(","), ...lista.map((r) => cols.map((c) => celda(r[c])).join(","))].join("\n");
}

// Fecha local en formato YYYY-MM-DD.
export function fechaISO(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(d.getTime())) return "";
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// Comprueba si una fecha ISO cae dentro de [desde, hasta] (inclusive).
export function enRango(fecha, desde, hasta) {
  const dia = String(fecha || "").slice(0, 10);
  if (!dia) return false;
  if (desde && dia < desde) return false;
  if (hasta && dia > hasta) return false;
  return true;
}
