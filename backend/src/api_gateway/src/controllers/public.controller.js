// Controlador del sitio publico (CommonJS). Devuelve objetos planos.
"use strict";

const store = require("../../../db/store");
const catalogo = require("../../../modules/catalogo/catalogo");
const pedidosSvc = require("../../../modules/pedidos/pedidos");
const enlaces = require("../../../security/enlaces");

const MENSAJES = {
  nuevo: "Recibimos tu pedido. En breve lo confirmamos.",
  pendiente_confirmacion: "Recibimos tu pedido. Te escribimos por WhatsApp para confirmarlo.",
  pendiente_pago: "Tu pedido quedo reservado. Completa el pago para iniciar la preparacion.",
  pendiente_comprobante: "Estamos esperando tu comprobante de transferencia.",
  comprobante_enviado: "Recibimos tu comprobante. Lo estamos verificando.",
  en_preparacion: "Estamos preparando tu pedido.",
  listo: "Tu pedido esta listo.",
  en_camino: "Tu pedido va en camino.",
  entregado: "Pedido entregado. Gracias por tu compra.",
  cancelado: "Este pedido fue cancelado."
};

exports.config = (req, res) => {
  const c = catalogo.config();
  res.json({
    horario: c.horario,
    stand: c.stand,
    whatsapp: c.whatsapp,
    whatsappDisplay: c.whatsappDisplay,
    instagram: c.instagram,
    moneda: c.moneda,
    niveles_picor: c.niveles_picor
  });
};

exports.standHoy = (req, res) => {
  const d = store.cargar();
  const hoy = new Date().toISOString().slice(0, 10);
  res.json({ stand: (d.agenda || []).filter((a) => a.fecha === hoy).map((a) => ({ lugar: a.lugar, desde: a.hora_ini, hasta: a.hora_fin })) });
};

exports.catalogo = (req, res) => {
  const cat = catalogo.catalogoPublico();
  res.json({
    productos: cat.productos.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      tipo: p.categoria === "combos" ? "combo" : "individual",
      categoria: p.categoria,
      descripcion: p.descripcion || "",
      precio: p.precio,
      img: p.img || "",
      logo: p.logo || "",
      tags: p.tags || [],
      emoji: ""
    }))
  });
};

exports.faqs = (req, res) => {
  const d = store.cargar();
  res.json({ faqs: d.faqs.slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((f) => ({ id: f.id, pregunta: f.pregunta, respuesta: f.respuesta })) });
};

exports.testimonios = (req, res) => {
  const d = store.cargar();
  res.json({
    testimonios: d.testimonios.filter((t) => t.publicado).map((t) => ({ id: t.id, nombre: t.nombre, texto: t.texto, estrellas: t.estrellas }))
  });
};

exports.crearPedido = (req, res) => {
  const r = pedidosSvc.crear({ ...(req.body || {}), canal: "web" });
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.status(201).json({
    id: r.pedido.id,
    token: enlaces.firmar({ codigo: r.pedido.id }),
    total: r.pedido.total,
    estado: r.pedido.estado,
    whatsapp: r.whatsapp
  });
};

exports.seguimiento = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Pedido no encontrado." });
  if (!enlaces.verificar(req.query.token, p.id)) {
    return res.status(403).json({ error: "enlace_invalido", message: "El enlace expiro o no es valido para este pedido." });
  }
  res.json({
    id: p.id,
    estado: p.estado,
    mensaje: MENSAJES[p.estado] || "",
    tipo_entrega: p.tipo_entrega,
    total: p.total,
    items: (p.items || []).map((i) => ({ producto_id: i.producto_id || i.id, nombre: i.nombre, cantidad: i.cantidad || i.qty })),
    calificado: Boolean(p.calificacion),
    fecha: p.fecha
  });
};

exports.validarCupon = (req, res) => {
  const d = store.cargar();
  const { codigo, subtotal } = req.body || {};
  const c = d.cupones.find((x) => String(x.codigo).toUpperCase() === String(codigo || "").toUpperCase() && x.activo);
  if (!c) return res.json({ valido: false });
  const base = Number(subtotal) || 0;
  const descuento = Math.round(base * (Number(c.porcentaje) / 100) * 100) / 100;
  res.json({ valido: true, codigo: c.codigo, porcentaje: c.porcentaje, descuento });
};

exports.postulacion = (req, res) => {
  const b = req.body || {};
  const nombre = String(b.nombre || "").trim();
  const telefono = String(b.telefono || "").replace(/\s+/g, "");
  if (nombre.length < 3) return res.status(422).json({ error: "nombre_invalido", message: "El nombre es obligatorio." });
  if (!/^\d{9,10}$/.test(telefono)) return res.status(422).json({ error: "telefono_invalido", message: "El telefono no es valido." });
  const d = store.cargar();
  const p = { id: store.nuevoId("post"), nombre, telefono, puesto: String(b.puesto || "General"), mensaje: String(b.mensaje || "").slice(0, 400), estado: "nueva", fecha: new Date().toISOString() };
  d.postulaciones.unshift(p);
  store.registrarActividad("sitio", "Postulacion de " + nombre);
  store.guardar();
  res.status(201).json({ ok: true, id: p.id });
};

exports.calificar = (req, res) => {
  const p = pedidosSvc.buscar(req.params.codigo);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Pedido no encontrado." });
  if (p.estado !== "entregado") return res.status(403).json({ error: "no_entregado", message: "Solo puedes calificar pedidos entregados." });
  if (p.calificacion) return res.status(409).json({ error: "ya_calificado", message: "Este pedido ya fue calificado." });

  const fin = String((req.body && (req.body.telefono_fin || req.body.tel4)) || "").replace(/\D/g, "");
  const telefono = String(p.cliente.telefono).replace(/\D/g, "");
  if (!fin || telefono.slice(-4) !== fin.slice(-4)) {
    return res.status(403).json({ error: "no_verificado", message: "Los ultimos 4 digitos no coinciden." });
  }
  const r = pedidosSvc.calificar(p.id, { estrellas: req.body.estrellas, texto: req.body.comentario });
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.json({ ok: true });
};
