// Repositorio de pedidos (CommonJS). Capa fina sobre la persistencia.
"use strict";

const store = require("../../../src/db/store");

function todos() {
  return store.cargar().pedidos;
}
function porCodigo(codigo) {
  return todos().find((p) => String(p.id).toUpperCase() === String(codigo).toUpperCase()) || null;
}
function guardar(pedido) {
  const d = store.cargar();
  const i = d.pedidos.findIndex((p) => p.id === pedido.id);
  if (i === -1) d.pedidos.unshift(pedido);
  else d.pedidos[i] = pedido;
  store.guardar();
  return pedido;
}

module.exports = { todos, porCodigo, guardar };
