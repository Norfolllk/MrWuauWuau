// Controlador de IA (CommonJS).
"use strict";

const store = require("../../../db/store");
const ia = require("../../../modules/ia/cliente");
const { ok, error } = require("../../../utils/respuestas");

function serieVentas() {
  const pedidos = store.cargar().pedidos || [];
  const porDia = new Map();
  const hoy = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(hoy);
    d.setDate(d.getDate() - i);
    porDia.set(d.toISOString().slice(0, 10), 0);
  }
  pedidos.forEach((p) => {
    const dia = String(p.fecha || "").slice(0, 10);
    if (porDia.has(dia) && p.pagado) porDia.set(dia, porDia.get(dia) + Number(p.total || 0));
  });
  return [...porDia.values()].map((n) => Math.round(n * 100) / 100);
}

exports.estado = (req, res) => ok(res, ia.estado());

exports.prediccion = async (req, res) => {
  try {
    const body = req.body || {};
    const serie = Array.isArray(body.serie) && body.serie.length ? body.serie : serieVentas();
    ok(res, await ia.predecir({ ...body, serie }));
  } catch (e) {
    error(res, 500, "ia_error", e.message);
  }
};

exports.recomendacion = async (req, res) => {
  try {
    ok(res, await ia.recomendar(req.body || {}));
  } catch (e) {
    error(res, 500, "ia_error", e.message);
  }
};

exports.procesamiento = async (req, res) => {
  try {
    ok(res, await ia.procesar(req.body || {}));
  } catch (e) {
    error(res, 500, "ia_error", e.message);
  }
};
