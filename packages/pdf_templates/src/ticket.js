// @mrwuau/pdf_templates - plantillas HTML imprimibles (ESM).
const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);

export function ticketHtml(pedido, { marca = "Mr. WuauWuau", whatsapp = "098 536 3375" } = {}) {
  const items = (pedido.items || [])
    .map((i) => `<tr><td>${esc(i.cantidad || i.qty)} x ${esc(i.nombre)}</td><td class="r">${money((i.precio_unitario != null ? i.precio_unitario : i.precio) * (i.cantidad || i.qty))}</td></tr>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Ticket ${esc(pedido.codigo || pedido.id)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  body { font-family: 'Courier New', monospace; font-size: 12px; color: #000; width: 72mm; margin: 0 auto; }
  h1 { font-size: 15px; text-align: center; margin: 0 0 2mm; }
  .c { text-align: center; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 1mm 0; vertical-align: top; }
  .r { text-align: right; }
  .line { border-top: 1px dashed #000; margin: 2mm 0; }
  .total { font-size: 14px; font-weight: bold; }
  @media print { .no-print { display: none; } }
</style></head>
<body>
  <h1>${esc(marca)}</h1>
  <p class="c">Golosinas mexicanas enchiladas</p>
  <div class="line"></div>
  <p><b>Pedido:</b> ${esc(pedido.codigo || pedido.id)}<br>
  <b>Cliente:</b> ${esc(pedido.cliente_nombre || (pedido.cliente && pedido.cliente.nombre) || "")}<br>
  <b>Fecha:</b> ${esc(new Date(pedido.fecha || Date.now()).toLocaleString("es-EC"))}</p>
  <div class="line"></div>
  <table>${items}</table>
  <div class="line"></div>
  <table>
    <tr><td>Subtotal</td><td class="r">${money(pedido.subtotal)}</td></tr>
    <tr><td>Envio</td><td class="r">${money(pedido.envio)}</td></tr>
    ${pedido.descuento ? `<tr><td>Descuento</td><td class="r">-${money(pedido.descuento)}</td></tr>` : ""}
    <tr class="total"><td>TOTAL</td><td class="r">${money(pedido.total)}</td></tr>
  </table>
  <div class="line"></div>
  <p class="c">Gracias por tu compra<br>WhatsApp ${esc(whatsapp)}</p>
  <p class="c no-print"><button onclick="window.print()">Imprimir</button></p>
</body></html>`;
}
