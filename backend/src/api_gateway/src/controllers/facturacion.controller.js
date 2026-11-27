// Controlador de facturacion electronica (CommonJS).
"use strict";

const facturacion = require("../../../modules/facturacion");
const { ok, creado, error } = require("../../../utils/respuestas");

function fallo(res, e) {
  return error(res, e.status || 500, e.code || "facturacion_error", e.message || "Error de facturacion.");
}

exports.estado = (req, res) => ok(res, facturacion.estado());

exports.listar = (req, res) => {
  ok(res, {
    facturas: facturacion.listar({ estado: req.query.estado, pedido: req.query.pedido })
  });
};

exports.obtener = (req, res) => {
  const f = facturacion.obtener(req.params.clave);
  if (!f) return error(res, 404, "factura_no_encontrada", "Factura no encontrada.");
  ok(res, f);
};

exports.emitir = async (req, res) => {
  try {
    const f = await facturacion.emitir(req.params.codigo, {
      forzar: Boolean(req.body && req.body.forzar),
      regenerar: Boolean(req.body && req.body.regenerar)
    });
    return creado(res, f);
  } catch (e) {
    return fallo(res, e);
  }
};

exports.procesar = async (req, res) => {
  try {
    return ok(res, await facturacion.procesarCola());
  } catch (e) {
    return fallo(res, e);
  }
};

exports.anular = (req, res) => {
  try {
    return ok(res, facturacion.anular(req.params.clave, req.body && req.body.motivo));
  } catch (e) {
    return fallo(res, e);
  }
};

exports.ride = (req, res) => {
  try {
    res.type("html").send(facturacion.ride(req.params.clave));
  } catch (e) {
    return fallo(res, e);
  }
};
