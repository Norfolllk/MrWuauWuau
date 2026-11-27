// Modelos de dominio (CommonJS). Reexporta los modulos canonicos.
"use strict";

module.exports = {
  Pedido: require("../../../src/modules/pedidos/pedidos"),
  Producto: require("../../../src/modules/catalogo/catalogo"),
  Precios: require("../../../src/modules/pedidos/precios")
};
