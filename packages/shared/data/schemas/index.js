// Esquemas de validacion compartidos (ESM, sin dependencias).
const TELEFONO = /^\d{9,10}$/;

export function validarPedido(body) {
  const errores = [];
  const nombre = String((body && body.nombre) || "").trim();
  const telefono = String((body && body.telefono) || "").replace(/\s+/g, "");
  const items = (body && body.items) || [];

  if (nombre.length < 3) errores.push({ campo: "nombre", mensaje: "Minimo 3 caracteres." });
  if (!TELEFONO.test(telefono)) errores.push({ campo: "telefono", mensaje: "Formato esperado: 0991234567." });
  if (!Array.isArray(items) || items.length === 0) errores.push({ campo: "items", mensaje: "Agrega al menos un producto." });
  if (Array.isArray(items) && items.length > 60) errores.push({ campo: "items", mensaje: "Demasiados productos." });
  if (body && body.tipo_entrega && !["recoger", "domicilio", "evento"].includes(body.tipo_entrega)) {
    errores.push({ campo: "tipo_entrega", mensaje: "Tipo de entrega invalido." });
  }
  if (body && body.tipo_entrega && body.tipo_entrega !== "recoger" && !String(body.direccion || "").trim()) {
    errores.push({ campo: "direccion", mensaje: "La direccion es obligatoria para domicilio o evento." });
  }
  return errores.length ? { ok: false, errores } : { ok: true };
}
