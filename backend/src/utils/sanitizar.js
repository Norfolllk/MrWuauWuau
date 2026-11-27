// Limpieza de texto libre en el servidor (defensa en profundidad).
"use strict";

function texto(valor, max = 500) {
  return String(valor == null ? "" : valor)
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function telefono(valor) {
  return String(valor == null ? "" : valor).replace(/[^\d]/g, "").slice(0, 15);
}

module.exports = { texto, telefono };
