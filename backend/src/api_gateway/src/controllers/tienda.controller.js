// Controlador de la tienda (CommonJS). Envelope { data } (tienda-core lo desenvuelve).
"use strict";

const config = require("../../../config");
const store = require("../../../db/store");
const catalogo = require("../../../modules/catalogo/catalogo");
const pedidosSvc = require("../../../modules/pedidos/pedidos");
const pagos = require("../../../modules/pedidos/pagos");
const whatsapp = require("../../../modules/tienda/whatsapp");
const enlaces = require("../../../security/enlaces");
const { ok, creado, error } = require("../../../utils/respuestas");

const ESTADOS_PAGABLES = ["nuevo", "pendiente_confirmacion", "pendiente_pago", "pendiente_comprobante"];

function comprobantePublico(c) {
  if (!c) return null;
  return {
    archivo: c.archivo,
    mime: c.mime || null,
    referencia: c.referencia || "",
    verificado: Boolean(c.verificado),
    subido: c.subido || null
  };
}

function pedidoTienda(p, { publico = false } = {}) {
  const token = enlaces.firmar({ codigo: p.id });
  return {
    codigo: p.id,
    id: p.id,
    token,
    tokenExpira: new Date(enlaces.expiracion(token)).toISOString(),
    estado: p.estado,
    creadoEn: p.fecha,
    total: p.total,
    subtotal: p.subtotal,
    envio: p.envio,
    descuento: p.descuento || 0,
    cupon: p.cupon || null,
    pagado: Boolean(p.pagado),
    metodo_pago: p.metodo_pago || null,
    unidades: (p.items || []).reduce((s, i) => s + Number(i.cantidad || i.qty || 0), 0),
    entrega: {
      tipo: p.tipo_entrega,
      zonaId: p.zona,
      direccion: publico ? "" : (p.cliente && p.cliente.direccion) || "",
      referencia: publico ? "" : (p.entrega_detalle && p.entrega_detalle.referencia) || ""
    },
    items: (p.items || []).map((i) => ({
      id: i.id || i.producto_id,
      qty: i.qty || i.cantidad,
      nombre: i.nombre,
      picor: i.picor,
      picorLabel: i.picor,
      extras: i.extras || [],
      extrasLabel: i.extras || [],
      precioUnitario: i.precio_unitario != null ? i.precio_unitario : i.precio,
      subtotal: Math.round(Number((i.precio_unitario != null ? i.precio_unitario : i.precio) || 0) * Number(i.cantidad || i.qty || 0) * 100) / 100
    })),
    historial: (p.historial || []).map((h) => ({ estado: h.estado, en: h.cambiado_en || h.fecha })),
    comprobante: comprobantePublico(p.comprobante),
    pago: p.pago
      ? {
          provider: p.pago.provider || null,
          estado: p.pago.estado || null,
          tarjeta: p.pago.tarjeta || null,
          referencia: p.pago.referencia || null,
          intentId: p.pago.intentId || null,
          confirmado: p.pago.confirmado || null
        }
      : null
  };
}

function whatsappLink(p) {
  const numero = String(config.tienda.whatsapp).replace(/\D/g, "");
  const texto = "Hola, quiero confirmar mi pedido " + p.id + " por $" + Number(p.total || 0).toFixed(2);
  return "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto);
}

function tokenValido(req, p) {
  const token = (req.query && req.query.token) || (req.body && req.body.token) || "";
  return enlaces.verificar(token, p.id);
}

function exigirToken(req, res, p) {
  if (!tokenValido(req, p)) {
    error(res, 403, "enlace_invalido", "El enlace expiro o no es valido para este pedido.");
    return false;
  }
  return true;
}

function marcaTarjeta(numero) {
  const n = String(numero || "").replace(/\D/g, "");
  if (/^4/.test(n)) return "Visa";
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "American Express";
  if (/^6/.test(n)) return "Discover";
  return "Tarjeta";
}

function marcarPagadoTarjeta(p, datos) {
  const d = store.cargar();
  const ahora = new Date().toISOString();
  const yaPagado = Boolean(p.pagado);

  p.pagado = true;
  p.metodo_pago = "tarjeta";
  if (ESTADOS_PAGABLES.includes(p.estado)) p.estado = "en_preparacion";
  p.pago = {
    ...(p.pago || {}),
    provider: datos.provider || (p.pago && p.pago.provider) || "mock",
    estado: "pagado",
    intentId: datos.intentId || (p.pago && p.pago.intentId) || null,
    tarjeta: datos.marca ? { marca: datos.marca, last4: datos.last4 || null } : (p.pago && p.pago.tarjeta) || null,
    referencia: datos.referencia || null,
    confirmado: ahora
  };
  p.historial.push({ fecha: ahora, estado: p.estado, nota: "Pago con tarjeta aprobado", cambiado_por: "pasarela", cambiado_en: ahora });

  if (!yaPagado) {
    d.caja.movimientos.push({ fecha: ahora, tipo: "ingreso", concepto: "Pedido " + p.id, monto: p.total, pedido_id: p.id, metodo: "tarjeta" });
  }
  store.registrarActividad("tienda", "Pago con tarjeta para " + p.id + " (" + p.pago.provider + ")");
  store.guardar();
  return p;
}

exports.menu = (req, res) => ok(res, catalogo.menu());
exports.config = (req, res) => ok(res, catalogo.config());

exports.crear = (req, res) => {
  const r = pedidosSvc.crear({ ...(req.body || {}), canal: "web" });
  if (!r.ok) return error(res, 422, r.code, r.message);
  creado(res, { pedido: pedidoTienda(r.pedido, { publico: true }), whatsapp: r.whatsapp || whatsappLink(r.pedido) });
};

exports.pedido = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;
  ok(res, { pedido: pedidoTienda(p, { publico: true }), whatsapp: whatsappLink(p) });
};

exports.porTelefono = (req, res) => {
  const lista = pedidosSvc.portelefono(req.query.telefono || "");
  ok(res, { pedidos: lista.map((p) => pedidoTienda(p, { publico: true })) });
};

exports.calificar = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;
  if (p.estado !== "entregado") return error(res, 403, "no_entregado", "Solo puedes calificar pedidos entregados.");
  if (p.calificacion) return error(res, 409, "ya_calificado", "Este pedido ya fue calificado.");

  const fin = String((req.body && (req.body.telefono_fin || req.body.tel4)) || "").replace(/\D/g, "");
  const telefono = String((p.cliente && p.cliente.telefono) || "").replace(/\D/g, "");
  if (!fin || telefono.slice(-4) !== fin.slice(-4)) {
    return error(res, 403, "no_verificado", "Los ultimos 4 digitos no coinciden.");
  }

  const r = pedidosSvc.calificar(p.id, req.body || {});
  if (!r.ok) return error(res, 422, r.code, r.message);
  ok(res, { pedido: pedidoTienda(r.pedido, { publico: true }) });
};

exports.comprobante = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;
  if (p.pagado) return error(res, 409, "pedido_ya_pagado", "Este pedido ya esta pagado.");
  if (!ESTADOS_PAGABLES.includes(p.estado)) {
    return error(res, 409, "estado_no_comprobante", "El pedido no admite comprobante en estado " + p.estado + ".");
  }
  const b = req.body || {};
  const dataUrl = String(b.dataUrl || "");
  const m = /^data:(image\/(png|jpe?g|webp)|application\/pdf);base64,/i.exec(dataUrl);
  if (!m) {
    return error(res, 422, "comprobante_invalido", "Adjunta una imagen (JPG/PNG/WEBP) o PDF del comprobante.");
  }
  if (dataUrl.length > 3 * 1024 * 1024) {
    return error(res, 413, "comprobante_muy_grande", "El comprobante supera el limite de 3 MB.");
  }

  p.comprobante = {
    archivo: String(b.filename || "comprobante").slice(0, 120),
    mime: m[1].toLowerCase(),
    referencia: String(b.referencia || "").slice(0, 80),
    verificado: false,
    dataUrl,
    subido: new Date().toISOString()
  };
  if (p.estado !== "comprobante_enviado") {
    p.estado = "comprobante_enviado";
    p.historial.push({
      fecha: new Date().toISOString(),
      estado: p.estado,
      nota: "Comprobante enviado",
      cambiado_por: "cliente",
      cambiado_en: new Date().toISOString()
    });
  }
  store.registrarActividad("tienda", "Comprobante recibido para " + p.id);
  store.guardar();

  Promise.resolve(whatsapp.notificarNegocio(
    "Comprobante recibido para " + p.id + "\nCliente: " + p.cliente.nombre + " - " + p.cliente.telefono +
    "\nTotal: $" + Number(p.total || 0).toFixed(2)
  )).catch(() => {});

  ok(res, { pedido: pedidoTienda(p, { publico: true }), whatsapp: whatsappLink(p) });
};

// --- Pasarelas de pago ---
exports.pagoIntento = async (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;
  if (p.pagado) return error(res, 409, "pedido_ya_pagado", "Este pedido ya esta pagado.");
  if (!ESTADOS_PAGABLES.includes(p.estado)) {
    return error(res, 409, "estado_no_pagable", "El pedido esta en estado " + p.estado + ".");
  }

  let checkout;
  try {
    checkout = await pagos.crearCheckout(p);
  } catch (e) {
    return error(res, e.status || 502, e.code || "pasarela_error", e.message);
  }

  const intentId = checkout.intentId || store.nuevoId("pi");
  p.pago = {
    provider: checkout.provider,
    estado: "requires_confirmation",
    intentId,
    checkoutUrl: checkout.checkoutUrl || null,
    creado: new Date().toISOString()
  };
  p.metodo_pago = "tarjeta";
  if (p.estado !== "pendiente_pago") {
    p.estado = "pendiente_pago";
    p.historial.push({
      fecha: new Date().toISOString(),
      estado: p.estado,
      nota: "Intento de pago con tarjeta",
      cambiado_por: "pasarela",
      cambiado_en: new Date().toISOString()
    });
  }
  store.guardar();

  ok(res, {
    provider: checkout.provider,
    intentId,
    checkoutUrl: checkout.checkoutUrl || null,
    checkoutExterno: Boolean(checkout.checkoutUrl),
    estado: "requires_confirmation"
  });
};

exports.pagoConfirmar = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;
  if (p.pagado) return ok(res, { pedido: pedidoTienda(p, { publico: true }), whatsapp: whatsappLink(p) });

  if (p.pago && p.pago.provider && p.pago.provider !== "mock") {
    return error(res, 409, "pago_externo", "Este pago se confirma en la pasarela. Usa /pagos/estado.");
  }
  if (!p.pago) {
    return error(res, 409, "sin_intento", "Primero crea un intento de pago.");
  }

  const b = req.body || {};
  const intentId = String(b.intentId || p.pago.intentId || "");
  if (!intentId || (p.pago.intentId && intentId !== p.pago.intentId)) {
    return error(res, 409, "intento_invalido", "El intento de pago no corresponde al pedido.");
  }

  const tarjeta = b.tarjeta || {};
  const numero = String(tarjeta.numero || "").replace(/\D/g, "");
  const cvv = String(tarjeta.cvv || "").replace(/\D/g, "");
  if (numero.length < 13 || numero.length > 19) return error(res, 422, "tarjeta_invalida", "Numero de tarjeta invalido.");
  if (cvv.length < 3 || cvv.length > 4) return error(res, 422, "cvv_invalido", "Codigo de seguridad invalido.");
  if (!/^\d{2}\/\d{2}$/.test(String(tarjeta.exp || ""))) return error(res, 422, "expiracion_invalida", "Usa el formato MM/AA.");

  marcarPagadoTarjeta(p, {
    intentId,
    provider: "mock",
    marca: marcaTarjeta(numero),
    last4: numero.slice(-4)
  });

  ok(res, { pedido: pedidoTienda(p, { publico: true }), whatsapp: whatsappLink(p) });
};

exports.pagoEstado = async (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (!exigirToken(req, res, p)) return;

  if (p.pagado) {
    return ok(res, {
      pedido: pedidoTienda(p, { publico: true }),
      whatsapp: whatsappLink(p),
      proveedor: (p.pago && p.pago.provider) || null,
      estadoPago: "pagado"
    });
  }
  if (!p.pago) {
    return ok(res, {
      pedido: pedidoTienda(p, { publico: true }),
      whatsapp: whatsappLink(p),
      proveedor: p.metodo_pago || null,
      estadoPago: p.estado
    });
  }
  if (p.pago.provider === "mock") {
    return ok(res, {
      pedido: pedidoTienda(p, { publico: true }),
      whatsapp: whatsappLink(p),
      proveedor: "mock",
      estadoPago: p.pago.estado || "pendiente"
    });
  }

  let resultado;
  try {
    resultado = await pagos.consultarPago(p.pago);
  } catch (e) {
    return error(res, e.status || 502, e.code || "pasarela_error", e.message);
  }

  if (resultado.pagado) {
    marcarPagadoTarjeta(p, {
      intentId: p.pago.intentId,
      provider: p.pago.provider,
      marca: resultado.marca,
      last4: resultado.last4,
      referencia: resultado.referencia
    });
  }

  ok(res, {
    pedido: pedidoTienda(p, { publico: true }),
    whatsapp: whatsappLink(p),
    proveedor: p.pago.provider,
    estadoPago: resultado.estado
  });
};

// --- Webhooks de pasarelas ---
exports.stripeWebhook = (req, res) => {
  const secreto = process.env.STRIPE_WEBHOOK_SECRET || "";
  if (!secreto) return error(res, 503, "webhook_no_configurado", "Define STRIPE_WEBHOOK_SECRET.");
  const crudo = req.rawBody || JSON.stringify(req.body || {});
  if (!pagos.verificarFirmaStripe(crudo, req.get("stripe-signature"), secreto)) {
    return error(res, 401, "firma_invalida", "Firma de Stripe invalida.");
  }
  let evento = req.body;
  if (typeof evento === "string") {
    try {
      evento = JSON.parse(evento);
    } catch (e) {
      evento = null;
    }
  }
  if (!evento || !evento.type) return error(res, 422, "evento_invalido", "Evento invalido.");

  const tipos = ["checkout.session.completed", "payment_intent.succeeded"];
  if (!tipos.includes(evento.type)) return ok(res, { recibido: true, ignorado: evento.type });

  const obj = (evento.data && evento.data.object) || {};
  const codigo = obj.client_reference_id || (obj.metadata && obj.metadata.codigo);
  if (!codigo) return ok(res, { recibido: true, sin_codigo: true });

  const p = pedidosSvc.buscar(codigo);
  if (!p) return ok(res, { recibido: true, pedido_no_encontrado: true });
  if (p.pagado) return ok(res, { recibido: true, ya_pagado: true, pedido: p.id });

  marcarPagadoTarjeta(p, {
    intentId: obj.payment_intent || obj.id,
    provider: "stripe",
    marca: "Stripe",
    last4: null,
    referencia: obj.payment_intent || obj.id
  });
  return ok(res, { recibido: true, pedido: p.id, estado: p.estado });
};

exports.payphoneConfirmar = async (req, res) => {
  const b = req.body || {};
  const codigo = b.clientTransactionId || b.clientTxId || b.codigo;
  if (!codigo) return error(res, 422, "codigo_requerido", "Falta clientTransactionId.");
  const p = pedidosSvc.buscar(codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (p.pagado) return ok(res, { pedido: pedidoTienda(p, { publico: true }), ya_pagado: true });

  const intentId = String(b.id != null ? b.id : b.paymentId != null ? b.paymentId : (p.pago && p.pago.intentId) || "");
  if (!intentId) return error(res, 422, "id_requerido", "Falta el id de Payphone.");

  let resultado;
  try {
    resultado = await pagos.consultarPago({ provider: "payphone", intentId, codigo: p.id });
  } catch (e) {
    return error(res, e.status || 502, e.code || "pasarela_error", e.message);
  }

  if (resultado.pagado) {
    marcarPagadoTarjeta(p, {
      intentId,
      provider: "payphone",
      marca: resultado.marca,
      last4: resultado.last4,
      referencia: resultado.referencia
    });
  }
  ok(res, {
    pedido: pedidoTienda(p, { publico: true }),
    whatsapp: whatsappLink(p),
    estadoPago: resultado.estado
  });
};

// --- Reservas de eventos ---
exports.agenda = (req, res) => {
  const r = pedidosSvc.crearReserva(req.body || {});
  if (!r.ok) return error(res, 422, r.code, r.message);
  creado(res, { reserva: r.reserva, whatsapp: r.whatsapp });
};

// --- Admin de la tienda (x-admin-token) ---
exports.adminListar = (req, res) => {
  const d = store.cargar();
  let lista = d.pedidos.slice();
  if (req.query.estado) lista = lista.filter((p) => p.estado === req.query.estado);
  const limite = Math.min(200, Number(req.query.limit) || 100);
  const pagados = d.pedidos.filter((p) => p.pagado);
  ok(res, {
    pedidos: lista.slice(0, limite).map(pedidoTienda),
    resumen: {
      totalPedidos: d.pedidos.length,
      ventasPagadas: Math.round(pagados.reduce((s, p) => s + Number(p.total || 0), 0) * 100) / 100,
      comprobantesPendientes: d.pedidos.filter((p) => p.comprobante && !p.comprobante.verificado).length,
      reservas: Array.isArray(d.reservas) ? d.reservas.length : 0
    }
  });
};

exports.adminDetalle = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  const datos = pedidoTienda(p);
  datos.cliente = p.cliente;
  datos.notas = p.nota || "";
  // El comprobante completo (con dataUrl) solo se entrega al panel autenticado.
  if (p.comprobante) datos.comprobante = { ...p.comprobante };
  ok(res, datos);
};

exports.adminVerificarComprobante = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p || !p.comprobante) return error(res, 404, "no_encontrado", "Comprobante no encontrado.");
  const b = req.body || {};
  const rechazar = b.aprobar === false || b.verificado === false;
  const ahora = new Date().toISOString();

  p.comprobante.verificado = !rechazar;
  p.comprobante.verificadoEn = ahora;
  p.comprobante.verificadoPor = String(b.actor || "panel").slice(0, 120);
  p.historial.push({
    fecha: ahora,
    estado: p.estado,
    nota: rechazar ? "Comprobante rechazado" : "Comprobante verificado",
    cambiado_por: "admin",
    cambiado_en: ahora
  });

  if (rechazar) {
    p.pagado = false;
    p.metodo_pago = null;
    p.estado = "pendiente_comprobante";
  } else if (!p.pagado) {
    p.pagado = true;
    p.metodo_pago = "transferencia";
    p.estado = "en_preparacion";
    store.cargar().caja.movimientos.push({
      fecha: ahora,
      tipo: "ingreso",
      concepto: "Pedido " + p.id,
      monto: p.total,
      pedido_id: p.id,
      metodo: "transferencia"
    });
  }

  store.registrarActividad("admin", "Comprobante de " + p.id + (rechazar ? " rechazado" : " verificado"));
  store.guardar();
  ok(res, { pedido: pedidoTienda(p) });
};

exports.adminEstado = (req, res) => {
  const r = pedidosSvc.cambiarEstado(req.params.codigo, req.body && req.body.estado);
  if (!r.ok) return error(res, 422, r.code, r.message);
  ok(res, pedidoTienda(r.pedido));
};

exports.posVenta = (req, res) => {
  const b = req.body || {};
  const r = pedidosSvc.crear({
    ...b,
    canal: "pos",
    metodo_pago: b.metodo_pago || b.metodo || (b.pago && b.pago.metodo) || "efectivo"
  });
  if (!r.ok) return error(res, 422, r.code, r.message);
  creado(res, { pedido: pedidoTienda(r.pedido), ticket: { codigo: r.pedido.id, total: r.pedido.total, items: r.pedido.items } });
};

// --- WhatsApp Business API ---
exports.whatsappVerificar = (req, res) => {
  if (!whatsapp.verificarWebhook(req.query)) {
    return error(res, 403, "webhook_no_verificado", "Token de verificacion invalido.");
  }
  res.type("text/plain").send(String(req.query["hub.challenge"] || ""));
};

exports.whatsappRecibir = (req, res) => {
  try {
    const firma = req.get("x-hub-signature-256");
    if (req.rawBody && !whatsapp.verificarFirma(req.rawBody, firma)) {
      return error(res, 401, "firma_invalida", "Firma del webhook invalida.");
    }
    const entradas = (req.body && req.body.entry) || [];
    store.registrarActividad("tienda", "Webhook WhatsApp recibido (" + entradas.length + " entradas)");
  } catch (e) {
    /* nunca romper el webhook */
  }
  res.sendStatus(200);
};
