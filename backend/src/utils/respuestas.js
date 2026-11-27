// Envoltorios de respuesta uniformes (CommonJS).
// Exito: { data: ... }. Error: { error: { code, message, request_id } }.
"use strict";

function ok(res, data, status = 200) {
  return res.status(status).json({ data });
}

function creado(res, data) {
  return ok(res, data, 201);
}

function error(res, status, code, message, detalle) {
  const cuerpo = { error: { code, message } };
  if (detalle !== undefined) cuerpo.error.detalle = detalle;
  if (res.locals && res.locals.requestId) cuerpo.error.request_id = res.locals.requestId;
  return res.status(status).json(cuerpo);
}

function noEncontrado(res, message = "Recurso no encontrado.") {
  return error(res, 404, "no_encontrado", message);
}

function invalido(res, message = "Datos invalidos.", detalle) {
  return error(res, 422, "validacion", message, detalle);
}

function noAutorizado(res, message = "Sesion requerida.") {
  return error(res, 401, "sin_sesion", message);
}

module.exports = { ok, creado, error, noEncontrado, invalido, noAutorizado };
