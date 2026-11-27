// Servicio de catalogo (CommonJS).
"use strict";

const store = require("../../db/store");
const configTienda = require("../../config");
const pagos = require("../pedidos/pagos");
const whatsapp = require("../tienda/whatsapp");
const precios = require("../pedidos/precios");
const { ESTADOS } = require("../pedidos/estados");

function menu() {
  return store.cargar().menu;
}

function productos({ soloActivos = true } = {}) {
  const d = store.cargar();
  return d.productos
    .filter((p) => (soloActivos ? p.activo : true))
    .sort((a, b) => a.orden - b.orden);
}

function producto(id) {
  return productos({ soloActivos: false }).find((p) => String(p.id) === String(id)) || null;
}

function config() {
  const d = store.cargar();
  return {
    ...d.config,
    banco: configTienda.tienda.banco,
    pasarela: { ...pagos.estadoPasarela(), habilitada: pagos.nombreProveedor() !== "off" },
    whatsappApi: whatsapp.estadoWhatsApp(),
    metodosPago: precios.METODOS_PAGO,
    estados: ESTADOS,
    zonas: (d.menu && d.menu.delivery) || []
  };
}

function catalogoPublico() {
  const m = menu();
  const activos = new Map(productos().map((p) => [String(p.id), p]));
  return {
    meta: m.meta,
    picor: m.picor,
    extras: m.extras,
    delivery: m.delivery,
    categorias: m.categories,
    productos: m.products
      .filter((p) => activos.has(String(p.id)))
      .map((p) => {
        const extra = activos.get(String(p.id));
        return { ...p, precio: extra.precio, descripcion: extra.descripcion || p.descripcion };
      })
  };
}

module.exports = { menu, productos, producto, config, catalogoPublico };
