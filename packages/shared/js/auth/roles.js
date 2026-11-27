// Roles y permisos compartidos (ESM).
export const ROLES = {
  titular:     { label: "Titular / Direccion", accent: "#FFC93C", modulos: ["resumen", "pedidos", "caja", "reportes", "clientes", "personal"] },
  operaciones: { label: "Operaciones",         accent: "#3EE8C6", modulos: ["resumen", "pedidos", "agenda", "inventario", "personal"] },
  calidad:     { label: "Calidad",             accent: "#8AB872", modulos: ["resumen", "calidad", "pedidos", "proveedores"] },
  marketing:   { label: "Marketing",           accent: "#F2870F", modulos: ["resumen", "marketing", "contenido", "clientes"] },
  produccion:  { label: "Produccion",          accent: "#FF9F3D", modulos: ["resumen", "produccion", "inventario", "pedidos"] },
  proveedor:   { label: "Proveedor",           accent: "#C47A3C", modulos: ["resumen", "catalogo", "inventario", "calidad"] },
  afiliado:    { label: "Afiliado / Distribuidor", accent: "#8CC43C", modulos: ["resumen", "catalogo", "pedidos", "caja"] },
  colaborador: { label: "Colaborador",         accent: "#4ADE80", modulos: ["resumen", "agenda", "pedidos", "personal"] },
  cliente:     { label: "Cliente",             accent: "#3B82F6", modulos: ["resumen", "catalogo", "pedidos", "marketing"] }
};

export function puede(rol, modulo) {
  const r = ROLES[rol];
  return Boolean(r && r.modulos.includes(modulo));
}

export function modulosDe(rol) {
  return (ROLES[rol] && ROLES[rol].modulos) || [];
}
