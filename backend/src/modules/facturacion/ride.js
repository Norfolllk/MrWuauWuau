// RIDE simple (HTML imprimible) para una factura autorizada o simulada.
"use strict";

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);

function renderRide(factura, pedido) {
  const items = (pedido.items || [])
    .map(
      (i) =>
        `<tr><td>${esc(i.cantidad || i.qty)} x ${esc(i.nombre)}</td>` +
        `<td class="r">${money((i.precio_unitario != null ? i.precio_unitario : i.precio) * (i.cantidad || i.qty))}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>RIDE ${esc(factura.clave_acceso)}</title>
<style>
  body { font-family: system-ui, sans-serif; color: #111; max-width: 820px; margin: 24px auto; padding: 0 18px; }
  h1 { color: #c00; margin: 0 0 4px; font-size: 1.5rem; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; font-size: 13px; margin: 14px 0; }
  .meta b { display: inline-block; min-width: 120px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
  th, td { border-bottom: 1px solid #ddd; padding: 7px 4px; text-align: left; }
  .r { text-align: right; }
  .total { font-size: 16px; font-weight: 700; }
  .box { border: 1px solid #ddd; border-radius: 8px; padding: 12px; margin-top: 14px; }
  .tag { display: inline-block; padding: 3px 10px; border-radius: 12px; background: #e8f7ee; color: #116b37; font-size: 12px; font-weight: 700; }
  @media print { .no-print { display: none; } }
</style></head>
<body>
  <h1>Mr. WuauWuau</h1>
  <div>RUC ${esc(factura.ruc)} · ${esc(factura.razon_social)}</div>
  <p><span class="tag">${esc(factura.estado)}</span></p>
  <div class="meta">
    <div><b>Clave de acceso</b>${esc(factura.clave_acceso)}</div>
    <div><b>Ambiente</b>${esc(factura.ambiente)}</div>
    <div><b>Autorizacion</b>${esc(factura.numero_autorizacion || factura.autorizacion || "-")}</div>
    <div><b>Fecha</b>${esc(factura.creado_en)}</div>
    <div><b>Cliente</b>${esc((pedido.cliente && pedido.cliente.nombre) || "")}</div>
    <div><b>Pedido</b>${esc(pedido.id)}</div>
  </div>
  <table><thead><tr><th>Detalle</th><th class="r">Valor</th></tr></thead><tbody>
    ${items}
    <tr><td>Subtotal</td><td class="r">${money(pedido.subtotal)}</td></tr>
    <tr><td>Envio</td><td class="r">${money(pedido.envio)}</td></tr>
    <tr><td>Descuento</td><td class="r">-${money(pedido.descuento)}</td></tr>
    <tr class="total"><td>TOTAL</td><td class="r">${money(pedido.total)}</td></tr>
  </tbody></table>
  <div class="box">Documento generado por Mr. WuauWuau. ${factura.estado === "dev_simulada" ? "Modo desarrollo: no enviado al SRI." : ""}</div>
  <p class="no-print"><button onclick="window.print()">Imprimir</button></p>
</body></html>`;
}

module.exports = { renderRide };
