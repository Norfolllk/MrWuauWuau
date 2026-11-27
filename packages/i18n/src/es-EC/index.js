// @mrwuau/i18n - textos en es-EC (ESM).
export const TEXTOS = {
  marca: "Mr. WuauWuau",
  tagline: "Frutas enchiladas, gomitas y chamoy casero.",
  pedido: {
    creado: "Pedido creado",
    confirmado: "Pedido confirmado",
    preparando: "Preparando tu pedido",
    listo: "Tu pedido esta listo",
    entregado: "Pedido entregado",
    cancelado: "Pedido cancelado"
  },
  errores: {
    red: "No pudimos conectar con el servidor.",
    validacion: "Revisa los datos del formulario."
  }
};

export function t(clave, fallback) {
  return clave.split(".").reduce((o, k) => (o && o[k] != null ? o[k] : undefined), TEXTOS) || fallback || clave;
}
