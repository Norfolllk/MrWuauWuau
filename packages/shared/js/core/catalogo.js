// Catalogo compartido (ESM). En el navegador se usa window.__MENU__ si existe.
import MENU from "../../data/catalogos/menu.json" with { type: "json" };

export const CATALOGO = MENU;

export function cargarCatalogo(menu = CATALOGO) {
  return {
    meta: menu.meta,
    picor: menu.picor,
    extras: menu.extras,
    delivery: menu.delivery,
    categorias: menu.categories,
    productos: menu.products
  };
}
