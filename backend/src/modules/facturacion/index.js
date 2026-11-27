// Servicio de facturacion electronica (CommonJS).
// En modo dev genera la factura y una autorizacion simulada (sin SRI).
// En modo produccion firma via SRI_FIRMADOR_URL y envia por SOAP al SRI.
"use strict";

const crypto = require("node:crypto");
const config = require("../../config");
const store = require("../../db/store");
const { generarClaveAcceso, validarClaveAcceso } = require("./clave-acceso");
const { construirFacturaXml } = require("./xml");
const { firmarXml, enviarSri } = require("./sri");
const { renderRide } = require("./ride");
const { FacturaError } = require("./errors");

function ahora() {
  return new Date().toISOString();
}

function estado() {
  const cfg = config.sri;
  return {
    habilitado: Boolean(cfg.wsEnabled),
    configurado: Boolean(cfg.ruc && cfg.razonSocial && (!cfg.wsEnabled || cfg.firmadorUrl)),
    ambiente: cfg.ambiente,
    ruc: cfg.ruc ? cfg.ruc.replace(/\d(?=\d{4})/g, "*") : "",
    razonSocial: cfg.razonSocial,
    establecimiento: cfg.establecimiento,
    puntoEmision: cfg.puntoEmision,
    iva: cfg.iva,
    firmadorConfigurado: Boolean(cfg.firmadorUrl),
    recepcionConfigurada: Boolean(cfg.recepcionUrl || cfg.apiUrl),
    autorizacionConfigurada: Boolean(cfg.autorizacionUrl || cfg.apiUrl),
    modo: cfg.wsEnabled ? "produccion" : "dev"
  };
}

function codigoNumerico(pedido) {
  const hash = crypto.createHash("sha1").update(String(pedido.id || pedido.codigo || "")).digest("hex");
  return String(parseInt(hash.slice(0, 8), 16)).padStart(8, "0").slice(-8);
}

function serie() {
  return String((config.sri.establecimiento || "001") + (config.sri.puntoEmision || "001")).padStart(6, "0").slice(-6);
}

function siguienteSecuencial(d) {
  const usados = (d.facturas || [])
    .map((f) => parseInt(String(f.secuencial || "0"), 10))
    .filter((n) => Number.isFinite(n));
  const siguiente = (usados.length ? Math.max(...usados) : 0) + 1;
  return String(siguiente).padStart(9, "0");
}

function listaFacturas() {
  return Array.isArray(store.cargar().facturas) ? store.cargar().facturas.slice() : [];
}

function listar({ estado: filtro, pedido } = {}) {
  let lista = listaFacturas();
  if (filtro) lista = lista.filter((f) => f.estado === filtro);
  if (pedido) lista = lista.filter((f) => String(f.pedido_id) === String(pedido));
  return lista.sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)));
}

function obtener(clave) {
  return listaFacturas().find((f) => String(f.clave_acceso) === String(clave)) || null;
}

async function emitir(codigo, opciones = {}) {
  const d = store.cargar();
  const pedido = d.pedidos.find((p) => String(p.id).toUpperCase() === String(codigo).toUpperCase());
  if (!pedido) throw new FacturaError(404, "pedido_no_encontrado", "Pedido no encontrado.");
  if (!pedido.pagado && opciones.forzar !== true) {
    throw new FacturaError(409, "pedido_no_pagado", "Solo se factura un pedido pagado (o usa forzar).");
  }

  const existente = (d.facturas || []).find((f) => String(f.pedido_id) === String(pedido.id) && f.estado !== "anulada");
  if (existente && opciones.regenerar !== true) return existente;

  const cfg = config.sri;
  if (cfg.wsEnabled && !cfg.ruc) {
    throw new FacturaError(503, "sri_no_configurado", "SRI_WS_ENABLED requiere SRI_RUC.");
  }
  const ruc = String(cfg.ruc || "9999999999999").replace(/\D/g, "");
  if (ruc.length !== 13) throw new FacturaError(503, "sri_no_configurado", "Configura SRI_RUC (13 digitos).");

  const fecha = new Date();
  const secuencial = siguienteSecuencial(d);
  const clave = generarClaveAcceso({
    fecha,
    tipoComprobante: "01",
    ruc,
    ambiente: cfg.ambiente || "1",
    serie: serie(),
    secuencial,
    codigoNumerico: codigoNumerico(pedido)
  });

  const factura = {
    clave_acceso: clave,
    pedido_id: pedido.id,
    estado: "pendiente",
    ambiente: cfg.ambiente || "1",
    tipo_emision: "1",
    ruc,
    razon_social: cfg.razonSocial || "Mr. WuauWuau",
    secuencial,
    creado_en: ahora(),
    actualizado_en: ahora(),
    error: null,
    autorizacion: null,
    numero_autorizacion: null
  };

  factura.xml = construirFacturaXml({ pedido, factura, config: cfg });

  if (cfg.wsEnabled) {
    try {
      const firmado = await firmarXml(factura.xml, cfg);
      factura.xml = firmado;
      const result = await enviarSri(firmado, clave, cfg);
      factura.estado = result.estado;
      factura.autorizacion = result.autorizacion;
      factura.numero_autorizacion = result.autorizacion;
      factura.fecha_autorizacion = result.fecha || null;
    } catch (e) {
      factura.estado = "error";
      factura.error = e.message;
      factura.codigo_error = e.code || "sri_error";
    }
  } else {
    factura.estado = "dev_simulada";
    factura.autorizacion = "DEV-" + clave.slice(-8);
    factura.numero_autorizacion = factura.autorizacion;
  }
  factura.actualizado_en = ahora();

  d.facturas = Array.isArray(d.facturas) ? d.facturas : [];
  d.facturas.unshift(factura);
  pedido.factura = {
    clave_acceso: clave,
    estado: factura.estado,
    autorizacion: factura.autorizacion || null
  };
  store.registrarActividad("facturacion", "Factura " + clave + " (" + factura.estado + ")");
  store.guardar();
  return factura;
}

async function procesarCola() {
  const d = store.cargar();
  const cfg = config.sri;
  let procesadas = 0;
  for (const f of d.facturas || []) {
    if (!["pendiente", "error"].includes(f.estado)) continue;
    try {
      if (cfg.wsEnabled) {
        const xml = f.xml && f.xml.includes("<Signature") ? f.xml : await firmarXml(f.xml, cfg);
        f.xml = xml;
        const result = await enviarSri(xml, f.clave_acceso, cfg);
        f.estado = result.estado;
        f.autorizacion = result.autorizacion;
        f.numero_autorizacion = result.autorizacion;
        f.error = null;
      } else {
        f.estado = "dev_simulada";
        f.autorizacion = "DEV-" + String(f.clave_acceso).slice(-8);
        f.numero_autorizacion = f.autorizacion;
        f.error = null;
      }
    } catch (e) {
      f.estado = "error";
      f.error = e.message;
    }
    f.actualizado_en = ahora();
    procesadas += 1;
  }
  if (procesadas) store.guardar();
  return { procesadas, pendientes: listar({ estado: "pendiente" }).length, errores: listar({ estado: "error" }).length };
}

function anular(clave, motivo) {
  const f = obtener(clave);
  if (!f) throw new FacturaError(404, "factura_no_encontrada", "Factura no encontrada.");
  if (f.estado === "anulada") return f;
  f.estado = "anulada";
  f.motivo_anulacion = String(motivo || "Anulacion administrativa").slice(0, 300);
  f.actualizado_en = ahora();
  store.registrarActividad("facturacion", "Factura " + clave + " anulada");
  store.guardar();
  return f;
}

function ride(clave) {
  const f = obtener(clave);
  if (!f) throw new FacturaError(404, "factura_no_encontrada", "Factura no encontrada.");
  const pedido = store.cargar().pedidos.find((p) => String(p.id) === String(f.pedido_id));
  if (!pedido) throw new FacturaError(404, "pedido_no_encontrado", "Pedido de la factura no encontrado.");
  return renderRide(f, pedido);
}

module.exports = {
  estado,
  listar,
  obtener,
  emitir,
  procesarCola,
  anular,
  ride,
  validarClaveAcceso,
  siguienteSecuencial,
  codigoNumerico
};
