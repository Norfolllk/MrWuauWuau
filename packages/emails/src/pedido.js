// @mrwuau/emails - plantillas de correo (ESM).
export function emailPedido(pedido, { marca = "Mr. WuauWuau" } = {}) {
  const filas = (pedido.items || [])
    .map((i) => `<tr><td style="padding:6px 0">${i.cantidad || i.qty} x ${i.nombre}</td><td align="right">$${Number((i.precio_unitario != null ? i.precio_unitario : i.precio) * (i.cantidad || i.qty)).toFixed(2)}</td></tr>`)
    .join("");
  return {
    asunto: `Pedido ${pedido.codigo || pedido.id} recibido - ${marca}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto">
      <h2 style="color:#FF1A1A">Pedido recibido</h2>
      <p>Hola ${pedido.cliente_nombre || ""}, registramos tu pedido <b>${pedido.codigo || pedido.id}</b>.</p>
      <table width="100%">${filas}</table>
      <p style="font-size:18px"><b>Total: $${Number(pedido.total || 0).toFixed(2)}</b></p>
      <p style="color:#666">Puedes seguir tu pedido con el codigo en el sitio.</p>
    </div>`
  };
}
