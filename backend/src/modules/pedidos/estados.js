// Estados canonicos del pedido (CommonJS).
// "pagado" NO es un estado: es el booleano p.pagado. El panel principal
// (apps/web/panel) trabaja con nuevo/en_preparacion/listo/entregado/cancelado.
"use strict";

const ESTADOS = [
  "nuevo",
  "pendiente_confirmacion",
  "pendiente_pago",
  "pendiente_comprobante",
  "comprobante_enviado",
  "en_preparacion",
  "listo",
  "en_camino",
  "entregado",
  "cancelado"
];

module.exports = { ESTADOS };
