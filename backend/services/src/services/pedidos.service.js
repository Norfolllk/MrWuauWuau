// Servicio de pedidos (CommonJS). Fachada de la capa de dominio.
"use strict";

const pedidos = require("../../../src/modules/pedidos/pedidos");

module.exports = {
  crear: pedidos.crear,
  buscar: pedidos.buscar,
  listar: pedidos.listar,
  cambiarEstado: pedidos.cambiarEstado,
  marcarPago: pedidos.marcarPago,
  calificar: pedidos.calificar,
  resumenDia: pedidos.resumenDia
};
