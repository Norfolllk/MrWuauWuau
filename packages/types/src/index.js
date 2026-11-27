// @mrwuau/types - JSDoc de las entidades principales.
/**
 * Producto del catalogo.
 * @typedef {Object} Producto
 * @property {string} id
 * @property {string} nombre
 * @property {"combos"|"vasos"|"charolas"|"bebidas"|"armalo"} categoria
 * @property {number} precio
 * @property {boolean} activo
 */

/**
 * Pedido.
 * @typedef {Object} Pedido
 * @property {string} codigo
 * @property {string} cliente_nombre
 * @property {number} total
 * @property {"nuevo"|"en_preparacion"|"listo"|"entregado"|"cancelado"} estado
 * @property {"recoger"|"domicilio"|"evento"} tipo_entrega
 */

export const ENTIDADES = ["Producto", "Pedido", "Cliente", "Inventario", "Proveedor", "Cupon", "Incidencia", "Postulacion"];
