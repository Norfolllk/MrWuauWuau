// Logger minimo con niveles (CommonJS).
"use strict";

const NIVELES = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

function nivelActual() {
  return NIVELES[process.env.LOG_LEVEL] || NIVELES.info;
}

function emitir(nivel, mensaje, extra) {
  if (NIVELES[nivel] < nivelActual()) return;
  const linea = `[${new Date().toISOString()}] ${nivel.toUpperCase()} ${mensaje}`;
  const destino = nivel === "error" ? console.error : nivel === "warn" ? console.warn : console.log;
  if (extra !== undefined) destino(linea, extra);
  else destino(linea);
}

module.exports = {
  debug: (m, e) => emitir("debug", m, e),
  info: (m, e) => emitir("info", m, e),
  warn: (m, e) => emitir("warn", m, e),
  error: (m, e) => emitir("error", m, e)
};
