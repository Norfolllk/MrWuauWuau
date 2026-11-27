// Calculo de precios de la tienda (CommonJS).
// Funcion pura: no toca disco ni red. El servidor SIEMPRE recalcula con esta
// funcion; nunca confia en el total que envia el cliente.
"use strict";

const METODOS_PAGO = ["whatsapp", "tarjeta", "transferencia", "efectivo"];

function aCentavos(valor) {
  return Math.round(Number(valor || 0) * 100);
}
function aDolares(centavos) {
  return Math.round(centavos) / 100;
}

function indexarMenu(menu) {
  return {
    productos: new Map(((menu && menu.products) || []).map((p) => [String(p.id), p])),
    picor: new Map(((menu && menu.picor) || []).map((p) => [String(p.id), p])),
    extras: new Map(((menu && menu.extras) || []).map((e) => [String(e.id), e])),
    entrega: new Map(((menu && menu.delivery) || []).map((d) => [String(d.id), d]))
  };
}

function validarLinea(linea, indice) {
  if (!linea || typeof linea !== "object") {
    return { ok: false, code: "linea_invalida", message: "Cada linea del pedido debe ser un objeto." };
  }
  const producto = indice.productos.get(String(linea.id));
  if (!producto) {
    return { ok: false, code: "producto_no_existe", message: "Producto desconocido: " + linea.id };
  }
  const qty = Math.trunc(Number(linea.qty));
  if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
    return { ok: false, code: "cantidad_invalida", message: "Cantidad invalida para " + producto.nombre };
  }
  const picorId = linea.picor ? String(linea.picor) : "sin";
  const opcionPicor = indice.picor.get(picorId);
  if (!opcionPicor) {
    return { ok: false, code: "picor_invalido", message: "Nivel de picor desconocido: " + picorId };
  }
  const extrasIds = Array.isArray(linea.extras) ? [...new Set(linea.extras.map(String))] : [];
  const extras = [];
  for (const id of extrasIds) {
    const extra = indice.extras.get(id);
    if (!extra) return { ok: false, code: "extra_invalido", message: "Extra desconocido: " + id };
    extras.push(extra);
  }
  return {
    ok: true,
    producto,
    qty,
    opcionPicor,
    extras,
    nota: String(linea.nota || "").slice(0, 240)
  };
}

function calcularLinea(linea, indice) {
  const v = validarLinea(linea, indice);
  if (!v.ok) return v;
  const centavosUnitario =
    aCentavos(v.producto.precio) +
    aCentavos(v.opcionPicor.precio) +
    v.extras.reduce((suma, e) => suma + aCentavos(e.precio), 0);
  return {
    ok: true,
    item: {
      id: v.producto.id,
      nombre: v.producto.nombre,
      categoria: v.producto.categoria,
      qty: v.qty,
      precioUnitario: aDolares(centavosUnitario),
      picor: v.opcionPicor.id,
      picorLabel: v.opcionPicor.label,
      extras: v.extras.map((e) => e.id),
      extrasLabel: v.extras.map((e) => e.label),
      nota: v.nota,
      subtotal: aDolares(centavosUnitario * v.qty)
    }
  };
}

function calcularResumen(lineas, menu, zonaEntregaId) {
  const indice = indexarMenu(menu);
  return calcularResumenConIndice(lineas, indice, zonaEntregaId);
}

function calcularResumenConIndice(lineas, indice, zonaEntregaId) {
  if (!Array.isArray(lineas) || lineas.length === 0) {
    return { ok: false, code: "pedido_vacio", message: "El pedido no tiene productos." };
  }
  if (lineas.length > 60) {
    return { ok: false, code: "pedido_demasiado_grande", message: "Demasiadas lineas en el pedido." };
  }
  const items = [];
  for (const linea of lineas) {
    const calculo = calcularLinea(linea, indice);
    if (!calculo.ok) return calculo;
    items.push(calculo.item);
  }
  const zona = indice.entrega.get(String(zonaEntregaId || "retiro")) || indice.entrega.get("retiro");
  if (!zona) return { ok: false, code: "zona_invalida", message: "Zona de entrega desconocida." };

  const subtotalCentavos = items.reduce((suma, i) => suma + aCentavos(i.subtotal), 0);
  const envioCentavos = aCentavos(zona.precio);
  return {
    ok: true,
    items,
    entrega: { id: zona.id, label: zona.label, precio: aDolares(envioCentavos) },
    subtotal: aDolares(subtotalCentavos),
    envio: aDolares(envioCentavos),
    total: aDolares(subtotalCentavos + envioCentavos),
    unidades: items.reduce((suma, i) => suma + i.qty, 0)
  };
}

// Aplica un cupon porcentual sobre el subtotal y devuelve el resumen recalculado.
function aplicarCupon(resumen, porcentaje) {
  const pct = Math.max(0, Math.min(100, Number(porcentaje) || 0));
  if (!resumen || !resumen.ok || pct === 0) return resumen;
  const descuento = aDolares(Math.round(aCentavos(resumen.subtotal) * (pct / 100)));
  const total = aDolares(aCentavos(resumen.subtotal) - aCentavos(descuento) + aCentavos(resumen.envio));
  return { ...resumen, descuento, cupon_porcentaje: pct, total: Math.max(0, total) };
}

module.exports = {
  METODOS_PAGO,
  aCentavos,
  aDolares,
  indexarMenu,
  validarLinea,
  calcularLinea,
  calcularResumen,
  calcularResumenConIndice,
  aplicarCupon
};
