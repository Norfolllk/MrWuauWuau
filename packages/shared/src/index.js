// @mrwuau/shared - punto de entrada (ESM).
export { CATALOGO, cargarCatalogo } from "../js/core/catalogo.js";
export { calcularResumen, aplicarCupon, METODOS_PAGO } from "../js/core/precios.js";
export { ROLES, puede, modulosDe } from "../js/auth/roles.js";
export { money, esc, fecha, hoy } from "../js/utils/formato.js";
export { validarPedido } from "../data/schemas/index.js";
