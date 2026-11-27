// Controlador del staff movil (CommonJS). Respuestas planas.
"use strict";

const store = require("../../../db/store");
const pedidosSvc = require("../../../modules/pedidos/pedidos");
const { error } = require("../../../utils/respuestas");
const { texto: limpiar } = require("../../../utils/sanitizar");

function hoyClave() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function usuarioActual(req) {
  const d = store.cargar();
  return d.usuarios.find((u) => u.id === (req.usuario && req.usuario.sub)) || null;
}
function turnoDe(req) {
  const d = store.cargar();
  const id = req.usuario && req.usuario.sub;
  if (!d.turnos[id]) d.turnos[id] = { abierto: false, abierto_en: null, cerrado_en: null };
  return d.turnos[id];
}
function efectivoDe(id) {
  const d = store.cargar();
  const hoy = hoyClave();
  return Math.round(
    d.caja.movimientos
      .filter((m) => m.tipo === "ingreso" && m.metodo === "efectivo" && String(m.fecha).slice(0, 10) === hoy)
      .reduce((s, m) => s + Number(m.monto || 0), 0) * 100
  ) / 100;
}

exports.pedidosHoy = (req, res) => {
  const d = store.cargar();
  const hoy = hoyClave();
  const lista = d.pedidos
    .filter((p) => String(p.fecha).slice(0, 10) === hoy && !["entregado", "cancelado"].includes(p.estado))
    .map((p) => ({
      id: p.id,
      estado: p.estado,
      tipo_entrega: p.tipo_entrega,
      cliente_nombre: p.cliente.nombre,
      cliente_tel: p.cliente.telefono,
      items: (p.items || []).map((i) => ({ cantidad: i.cantidad || i.qty, nombre: i.nombre, picor: i.picor })),
      total: p.total,
      pagado: Boolean(p.pagado),
      metodo_pago: p.metodo_pago
    }));
  res.json({ pedidos: lista });
};

exports.checklist = (req, res) => {
  const d = store.cargar();
  res.json({
    fecha: hoyClave(),
    items: d.checklist.map((i) => ({ id: i.id, item_id: i.id, nombre: i.label || i.nombre, label: i.label || i.nombre, cantidad_texto: i.cantidad_texto || "", listo: Boolean(i.listo) }))
  });
};

exports.incidencias = (req, res) => {
  const d = store.cargar();
  res.json({
    incidencias: (d.incidencias || []).filter((i) => i.estado === "abierta").map((i) => ({ id: i.id, descripcion: i.descripcion, estado: i.estado, fecha: i.fecha, pedido_id: i.pedido_id }))
  });
};

exports.turno = (req, res) => {
  const d = store.cargar();
  const hoy = hoyClave();
  const t = turnoDe(req);
  const entregas = d.pedidos.filter((p) => String(p.fecha).slice(0, 10) === hoy && p.estado === "entregado").length;
  res.json({
    stand_hoy: (d.agenda || []).filter((a) => a.fecha === hoy).map((a) => ({ lugar: a.lugar, desde: a.hora_ini, hasta: a.hora_fin })),
    efectivo_cobrado: efectivoDe(),
    entregas,
    abierto: Boolean(t.abierto),
    cerrado: Boolean(t.cerrado_en)
  });
};

exports.entregar = (req, res) => {
  const p = pedidosSvc.buscar(req.params.id);
  if (!p) return error(res, 404, "no_encontrado", "Pedido no encontrado.");
  if (String(p.fecha).slice(0, 10) !== hoyClave()) {
    return error(res, 403, "fuera_de_turno", "Solo puedes entregar pedidos de hoy.");
  }
  if (p.asignado_a && String(p.asignado_a) !== String(req.usuario && req.usuario.sub)) {
    return error(res, 403, "sin_permiso", "Este pedido esta asignado a otro colaborador.");
  }
  const t = turnoDe(req);
  if (t.cerrado_en) return error(res, 403, "turno_cerrado", "Tu turno esta cerrado. Pide al Admin que lo reabra.");

  const b = req.body || {};
  if (!p.pagado) {
    const cobro = String(b.cobro || "efectivo");
    if (!["efectivo", "transferencia"].includes(cobro)) return error(res, 422, "cobro_invalido", "Forma de cobro invalida.");
    pedidosSvc.marcarPago(p.id, { pagado: true, metodo: cobro });
  }
  const r = pedidosSvc.cambiarEstado(p.id, "entregado");
  if (!r.ok) return error(res, 422, r.code, r.message);
  res.json({ ok: true, pedido: { id: r.pedido.id, estado: r.pedido.estado } });
};

exports.crearIncidencia = (req, res) => {
  const b = req.body || {};
  const descripcion = limpiar(b.descripcion || "", 400);
  if (descripcion.length < 4) return error(res, 422, "descripcion_invalida", "Describe la incidencia.");
  const d = store.cargar();
  const u = usuarioActual(req);
  const inc = {
    id: store.nuevoId("inc"),
    descripcion: descripcion.slice(0, 400),
    estado: "abierta",
    fecha: new Date().toISOString(),
    pedido_id: b.pedido_id || null,
    por: u ? u.nombre : "Staff"
  };
  d.incidencias.unshift(inc);
  store.registrarActividad("staff", "Incidencia reportada: " + inc.descripcion.slice(0, 60));
  store.guardar();
  res.status(201).json({ ok: true, incidencia: inc });
};

exports.marcarChecklist = (req, res) => {
  const d = store.cargar();
  const item = d.checklist.find((i) => i.id === req.params.id);
  if (!item) return error(res, 404, "no_encontrado", "Item no encontrado.");
  item.listo = Boolean(req.body && req.body.listo);
  store.guardar();
  res.json({ ok: true });
};

exports.cerrarTurno = (req, res) => {
  const t = turnoDe(req);
  t.abierto = false;
  t.cerrado_en = new Date().toISOString();
  store.guardar();
  res.json({ ok: true, cerrado: true });
};
