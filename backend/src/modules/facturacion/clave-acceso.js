// Clave de acceso del SRI Ecuador (49 digitos) y digito verificador modulo 11.
"use strict";

function digitos(valor) {
  return String(valor == null ? "" : valor).replace(/\D/g, "");
}

function fechaPartes(fecha) {
  const d = fecha instanceof Date ? fecha : new Date(fecha || Date.now());
  if (Number.isNaN(d.getTime())) throw new Error("Fecha invalida para la clave de acceso.");
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return { dd, mm, yyyy };
}

function digitoVerificador(base48) {
  let suma = 0;
  let factor = 2;
  for (let i = base48.length - 1; i >= 0; i -= 1) {
    suma += Number(base48[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = suma % 11;
  const dv = 11 - resto;
  if (dv === 11) return 0;
  if (dv === 10) return 1;
  return dv;
}

/**
 * Genera la clave de acceso de 49 digitos.
 * @param {{fecha?:Date|string, tipoComprobante?:string, ruc:string, ambiente?:string,
 *   serie:string, secuencial:string|number, codigoNumerico?:string|number, tipoEmision?:string}} p
 */
function generarClaveAcceso(p = {}) {
  const { dd, mm, yyyy } = fechaPartes(p.fecha);
  const tipoComprobante = digitos(p.tipoComprobante || "01").padStart(2, "0").slice(-2);
  const ruc = digitos(p.ruc);
  if (ruc.length !== 13) throw new Error("El RUC debe tener 13 digitos.");
  const ambiente = digitos(p.ambiente || "1").slice(-1);
  const serie = digitos(p.serie).padStart(6, "0").slice(-6);
  const secuencial = digitos(p.secuencial).padStart(9, "0").slice(-9);
  const codigo = digitos(p.codigoNumerico != null ? p.codigoNumerico : Date.now()).padStart(8, "0").slice(-8);
  const tipoEmision = digitos(p.tipoEmision || "1").slice(-1);

  const base = `${dd}${mm}${yyyy}${tipoComprobante}${ruc}${ambiente}${serie}${secuencial}${codigo}${tipoEmision}`;
  if (base.length !== 48) throw new Error("La base de la clave debe tener 48 digitos (tiene " + base.length + ").");
  return base + String(digitoVerificador(base));
}

function validarClaveAcceso(clave) {
  const valor = digitos(clave);
  if (valor.length !== 49) return false;
  return digitoVerificador(valor.slice(0, 48)) === Number(valor[48]);
}

module.exports = { generarClaveAcceso, validarClaveAcceso, digitoVerificador, fechaPartes };
