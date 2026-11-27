// Precios compartidos (ESM). Misma logica que backend/src/modules/pedidos/precios.js.
export const METODOS_PAGO = ["whatsapp", "tarjeta", "transferencia", "efectivo"];

const aCentavos = (v) => Math.round(Number(v || 0) * 100);
const aDolares = (c) => Math.round(c) / 100;

function indexar(menu) {
  return {
    productos: new Map((menu.products || []).map((p) => [String(p.id), p])),
    picor: new Map((menu.picor || []).map((p) => [String(p.id), p])),
    extras: new Map((menu.extras || []).map((e) => [String(e.id), e])),
    entrega: new Map((menu.delivery || []).map((d) => [String(d.id), d]))
  };
}

export function calcularResumen(lineas, menu, zonaEntregaId = "retiro") {
  const ind = indexar(menu);
  if (!Array.isArray(lineas) || lineas.length === 0) {
    return { ok: false, code: "pedido_vacio", message: "El pedido no tiene productos." };
  }
  const items = [];
  for (const linea of lineas) {
    const p = ind.productos.get(String(linea.id));
    if (!p) return { ok: false, code: "producto_no_existe", message: "Producto desconocido: " + linea.id };
    const qty = Math.trunc(Number(linea.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      return { ok: false, code: "cantidad_invalida", message: "Cantidad invalida para " + p.nombre };
    }
    const picor = ind.picor.get(String(linea.picor || "sin"));
    if (!picor) return { ok: false, code: "picor_invalido", message: "Nivel de picor desconocido." };
    const extras = (linea.extras || []).map((id) => ind.extras.get(String(id))).filter(Boolean);
    const unitario = aCentavos(p.precio) + aCentavos(picor.precio) + extras.reduce((s, e) => s + aCentavos(e.precio), 0);
    items.push({ id: p.id, nombre: p.nombre, qty, precioUnitario: aDolares(unitario), picor: picor.id, extras: extras.map((e) => e.id), subtotal: aDolares(unitario * qty) });
  }
  const zona = ind.entrega.get(String(zonaEntregaId)) || ind.entrega.get("retiro");
  if (!zona) return { ok: false, code: "zona_invalida", message: "Zona desconocida." };
  const subtotal = items.reduce((s, i) => s + aCentavos(i.subtotal), 0);
  const envio = aCentavos(zona.precio);
  return {
    ok: true,
    items,
    entrega: { id: zona.id, label: zona.label, precio: aDolares(envio) },
    subtotal: aDolares(subtotal),
    envio: aDolares(envio),
    total: aDolares(subtotal + envio),
    unidades: items.reduce((s, i) => s + i.qty, 0)
  };
}

export function aplicarCupon(resumen, porcentaje) {
  const pct = Math.max(0, Math.min(100, Number(porcentaje) || 0));
  if (!resumen || !resumen.ok || pct === 0) return resumen;
  const descuento = aDolares(Math.round(aCentavos(resumen.subtotal) * (pct / 100)));
  return {
    ...resumen,
    descuento,
    cupon_porcentaje: pct,
    total: Math.max(0, aDolares(aCentavos(resumen.subtotal) - aCentavos(descuento) + aCentavos(resumen.envio)))
  };
}
