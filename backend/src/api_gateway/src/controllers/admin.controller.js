// Controlador del panel de administracion (CommonJS).
// Devuelve objetos planos (sin envelope): el cliente `portal.js` no desenvuelve `data`.
"use strict";

const store = require("../../../db/store");
const pedidosSvc = require("../../../modules/pedidos/pedidos");
const auth = require("../../../modules/equipo/auth");

const CANAL = { web: "sitio_web", sitio_web: "sitio_web", pos: "stand", stand: "stand", whatsapp: "whatsapp", cliente: "cliente" };
const ESTADOS = ["nuevo", "en_preparacion", "listo", "entregado", "cancelado"];

function hoyClave() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function enRango(fechaISO, desde, hasta) {
  const dia = String(fechaISO).slice(0, 10);
  if (desde && dia < desde) return false;
  if (hasta && dia > hasta) return false;
  return true;
}

// El panel principal trabaja con 5 estados; los estados de la tienda en espera
// se muestran como "nuevo" para que el pedido aparezca y se pueda avanzar.
function estadoVista(estado) {
  return ["pendiente_confirmacion", "pendiente_pago", "pendiente_comprobante", "comprobante_enviado"].includes(estado)
    ? "nuevo"
    : estado;
}
function fmtPedido(p) {
  return {
    id: p.id,
    estado: estadoVista(p.estado),
    estado_real: p.estado,
    cliente_nombre: p.cliente.nombre,
    cliente_tel: p.cliente.telefono,
    direccion: p.cliente.direccion || "",
    items: (p.items || []).map((i) => ({
      nombre: i.nombre,
      cantidad: i.cantidad,
      precio_unitario: i.precio_unitario != null ? i.precio_unitario : i.precio,
      picor: i.picor
    })),
    tipo_entrega: p.tipo_entrega,
    fecha_solicitada: p.fecha,
    canal: CANAL[p.canal] || p.canal,
    pagado: Boolean(p.pagado),
    metodo_pago: p.metodo_pago,
    total: p.total,
    subtotal: p.subtotal,
    envio: p.envio,
    descuento: p.descuento || 0,
    cupon_codigo: p.cupon || null,
    notas: p.nota || "",
    calificacion: p.calificacion ? { estrellas: p.calificacion, comentario: p.calificacion_texto || "" } : null,
    historial: (p.historial || []).map((h) => ({
      estado: h.estado,
      cambiado_por: h.cambiado_por || "sistema",
      cambiado_en: h.cambiado_en || h.fecha
    }))
  };
}
function cajaEnRango(d, desde, hasta) {
  const movs = (d.caja.movimientos || []).filter((m) => enRango(m.fecha, desde, hasta));
  const ingresos = movs.filter((m) => m.tipo === "ingreso").reduce((s, m) => s + Number(m.monto || 0), 0);
  const gastos = movs.filter((m) => m.tipo !== "ingreso").reduce((s, m) => s + Number(m.monto || 0), 0);
  return {
    ingresos: Math.round(ingresos * 100) / 100,
    gastos: Math.round(gastos * 100) / 100,
    balance: Math.round((ingresos - gastos) * 100) / 100,
    movimientos: movs
      .map((m) => ({ ...m, creado_por: m.creado_por || "sistema" }))
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
  };
}

// ---------- GET ----------
exports.resumen = (req, res) => {
  const d = store.cargar();
  const hoy = hoyClave();
  const delDia = d.pedidos.filter((p) => String(p.fecha).slice(0, 10) === hoy);
  const conteo = { nuevo: 0, en_preparacion: 0, listo: 0, entregado: 0, cancelado: 0 };
  delDia.forEach((p) => {
    const e = estadoVista(p.estado);
    if (conteo[e] != null) conteo[e] += 1;
  });
  conteo.entregados_hoy = delDia.filter((p) => p.estado === "entregado").length;

  const caja = cajaEnRango(d, hoy, hoy);
  const stock_bajo = (d.inventario || []).filter((i) => i.stock_actual < i.stock_minimo).map((i) => ({
    nombre: i.nombre, stock_actual: i.stock_actual, stock_minimo: i.stock_minimo, unidad: i.unidad
  }));
  const stand_hoy = (d.agenda || []).filter((a) => a.fecha === hoy).map((a) => ({ lugar: a.lugar, desde: a.hora_ini, hasta: a.hora_fin }));
  const proximas = d.pedidos
    .filter((p) => !["entregado", "cancelado"].includes(p.estado))
    .sort((a, b) => (a.fecha > b.fecha ? 1 : -1))
    .slice(0, 8)
    .map((p) => ({ id: p.id, fecha_solicitada: p.fecha, cliente_nombre: p.cliente.nombre, tipo_entrega: p.tipo_entrega, estado: estadoVista(p.estado) }));

  res.json({ pedidos: conteo, caja_hoy: { ingresos: caja.ingresos, gastos: caja.gastos, balance: caja.balance }, stock_bajo, stand_hoy, proximas_entregas: proximas });
};

exports.pedidos = (req, res) => {
  const lista = pedidosSvc
    .listar({ q: req.query.q, desde: req.query.desde, hasta: req.query.hasta })
    .filter((p) => !req.query.estado || estadoVista(p.estado) === req.query.estado)
    .slice(0, 200);
  res.json({ pedidos: lista.map(fmtPedido) });
};

exports.pedido = (req, res) => {
  const p = pedidosSvc.buscar(req.params.id);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Pedido no encontrado." });
  res.json(fmtPedido(p));
};

exports.agenda = (req, res) => {
  const d = store.cargar();
  res.json({ agenda: (d.agenda || []).slice().sort((a, b) => (a.fecha + a.hora_ini < b.fecha + b.hora_ini ? -1 : 1)) });
};

exports.incidencias = (req, res) => {
  const d = store.cargar();
  let lista = d.incidencias || [];
  if (req.query.estado) lista = lista.filter((i) => i.estado === req.query.estado);
  res.json({
    incidencias: lista.map((i) => ({ ...i, reportado_por: i.por || "Staff", creado_en: i.fecha }))
  });
};

exports.productos = (req, res) => {
  const d = store.cargar();
  res.json({ productos: d.productos.slice().sort((a, b) => a.orden - b.orden) });
};

exports.cupones = (req, res) => {
  const d = store.cargar();
  res.json({
    cupones: d.cupones.map((c) => ({
      ...c,
      usos: d.pedidos.filter((p) => p.cupon === c.codigo && p.estado !== "cancelado").length
    }))
  });
};

exports.clientes = (req, res) => {
  const d = store.cargar();
  let cl = d.clientes.slice();
  if (req.query.q) {
    const t = String(req.query.q).toLowerCase();
    cl = cl.filter((c) => String(c.nombre).toLowerCase().includes(t) || String(c.telefono).includes(t));
  }
  const salida = cl.map((c) => {
    const suyos = d.pedidos.filter((p) => p.cliente && String(p.cliente.telefono) === String(c.telefono));
    const validos = suyos.filter((p) => p.estado !== "cancelado");
    return {
      telefono: c.telefono,
      nombre: c.nombre,
      notas: c.notas,
      direccion_habitual: c.direccion_habitual,
      pedidos: suyos.length,
      gastado: Math.round(validos.reduce((s, p) => s + Number(p.total || 0), 0) * 100) / 100,
      ultimo_pedido: suyos.length ? suyos.map((p) => p.fecha).sort().slice(-1)[0] : null
    };
  });
  res.json({ clientes: salida });
};

// Detalle de un cliente con su historial (GET /api/admin/clientes/:telefono).
exports.cliente = (req, res) => {
  const d = store.cargar();
  const cl = d.clientes.find((c) => String(c.telefono) === String(req.params.telefono));
  if (!cl) return res.status(404).json({ error: "no_encontrado", message: "Cliente no encontrado." });
  const historial = d.pedidos
    .filter((p) => p.cliente && String(p.cliente.telefono) === String(cl.telefono))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
    .map((p) => ({ id: p.id, estado: p.estado, total: p.total, creado_en: p.fecha }));
  res.json({
    telefono: cl.telefono,
    nombre: cl.nombre,
    direccion_habitual: cl.direccion_habitual || "",
    notas: cl.notas || "",
    historial
  });
};

exports.calificaciones = (req, res) => {
  const d = store.cargar();
  const cals = d.calificaciones || [];
  const total = cals.length;
  const promedio = total ? cals.reduce((s, c) => s + Number(c.estrellas || 0), 0) / total : 0;
  const entregados = d.pedidos.filter((p) => p.estado === "entregado");
  res.json({
    promedio,
    total,
    por_calificar: entregados.filter((p) => !p.calificacion).length,
    calificaciones: cals.map((c) => ({ cliente_nombre: c.cliente, pedido_id: c.pedido, estrellas: c.estrellas, comentario: c.comentario || "", creado_en: c.fecha }))
  });
};

exports.inventario = (req, res) => {
  const d = store.cargar();
  res.json({
    items: d.inventario.map((i) => ({ ...i, bajo: i.stock_actual < i.stock_minimo }))
  });
};

exports.checklist = (req, res) => {
  const d = store.cargar();
  res.json({
    fecha: hoyClave(),
    items: d.checklist.map((i) => ({ item_id: i.id, nombre: i.label || i.nombre, cantidad_texto: i.cantidad_texto || "", listo: Boolean(i.listo) }))
  });
};

exports.proveedores = (req, res) => res.json({ proveedores: store.cargar().proveedores });

exports.caja = (req, res) => {
  const d = store.cargar();
  const desde = req.query.desde || hoyClave();
  const hasta = req.query.hasta || hoyClave();
  res.json({ ...cajaEnRango(d, desde, hasta), desde, hasta });
};

exports.reportes = (req, res) => {
  const d = store.cargar();
  const desde = req.query.desde || hoyClave();
  const hasta = req.query.hasta || hoyClave();
  const enRangoP = d.pedidos.filter((p) => enRango(p.fecha, desde, hasta));
  const validos = enRangoP.filter((p) => p.estado !== "cancelado");
  const ventas = validos.filter((p) => p.pagado).reduce((s, p) => s + Number(p.total || 0), 0);

  const unidades = new Map();
  validos.forEach((p) => (p.items || []).forEach((i) => {
    const k = i.nombre;
    unidades.set(k, (unidades.get(k) || 0) + Number(i.cantidad || 0));
  }));
  const canales = new Map();
  validos.forEach((p) => {
    const k = CANAL[p.canal] || p.canal;
    canales.set(k, (canales.get(k) || 0) + Number(p.total || 0));
  });
  const entregas = new Map();
  validos.forEach((p) => entregas.set(p.tipo_entrega, (entregas.get(p.tipo_entrega) || 0) + 1));

  res.json({
    pedidos_validos: validos.length,
    ventas: Math.round(ventas * 100) / 100,
    ticket_promedio: validos.length ? Math.round((ventas / validos.length) * 100) / 100 : 0,
    cancelados: enRangoP.filter((p) => p.estado === "cancelado").length,
    unidades_por_producto: [...unidades.entries()].map(([producto, u]) => ({ producto, unidades: u })).sort((a, b) => b.unidades - a.unidades),
    ventas_por_canal: [...canales.entries()].map(([canal, t]) => ({ canal, total: Math.round(t * 100) / 100 })),
    pedidos_por_entrega: [...entregas.entries()].map(([tipo_entrega, n]) => ({ tipo_entrega, pedidos: n }))
  });
};

exports.testimonios = (req, res) => res.json({ testimonios: store.cargar().testimonios });
exports.faqs = (req, res) => res.json({ faqs: store.cargar().faqs.slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)) });

exports.postulaciones = (req, res) => {
  const d = store.cargar();
  let lista = d.postulaciones || [];
  if (req.query.estado) lista = lista.filter((p) => p.estado === req.query.estado);
  res.json({ postulaciones: lista.map((p) => ({ ...p, creado_en: p.fecha })) });
};

exports.usuarios = (req, res) => {
  const d = store.cargar();
  res.json({
    usuarios: d.usuarios.map((u) => ({ id: u.id, nombre: u.nombre, rol: u.rol, activo: u.activo !== false, bloqueado: Boolean(u.bloqueado) }))
  });
};

exports.turnos = (req, res) => {
  const d = store.cargar();
  const hoy = hoyClave();
  const lista = Object.entries(d.turnos || {}).map(([id, t]) => {
    const u = d.usuarios.find((x) => x.id === id);
    const efectivo = d.caja.movimientos
      .filter((m) => m.tipo === "ingreso" && m.metodo === "efectivo" && String(m.fecha).slice(0, 10) === hoy)
      .reduce((s, m) => s + Number(m.monto || 0), 0);
    return { usuario_id: id, nombre: u ? u.nombre : id, cerrado_en: t.cerrado_en || null, abierto: Boolean(t.abierto), efectivo_cobrado: Math.round(efectivo * 100) / 100 };
  });
  res.json({ fecha: hoy, turnos: lista });
};

exports.actividad = (req, res) => {
  const d = store.cargar();
  let lista = d.actividad || [];
  if (req.query.portal) lista = lista.filter((a) => a.portal === req.query.portal);
  const limite = Math.min(300, Number(req.query.limite) || 100);
  res.json({ actividad: lista.slice(0, limite).map((a) => ({ quien: a.quien || "sistema", portal: a.portal, texto: a.texto, fecha: a.fecha })) });
};

exports.config = (req, res) => res.json(store.cargar().config);

exports.integraciones = (req, res) => {
  const definidas = [
    ["SRI (facturacion electronica)", "SRI_RUC"],
    ["WhatsApp Business", "WHATSAPP_TOKEN"],
    ["Stripe", "STRIPE_SECRET_KEY"],
    ["Payphone", "PAYPHONE_TOKEN"],
    ["Banco", "BANCO_API_KEY"],
    ["Rappi", "RAPPI_API_KEY"],
    ["PedidosYa", "PEDIDOSYA_KEY"],
    ["Datafono", "DATAFONO_HOST"],
    ["SMTP", "SMTP_HOST"],
    ["IA", "AI_SERVICE_URL"]
  ];
  const integraciones = definidas.map(([nombre, variable]) => ({
    nombre,
    variable,
    requerida: true,
    configurada: Boolean(process.env[variable])
  }));
  const configuradas = integraciones.filter((i) => i.configurada).length;
  res.json({
    integraciones,
    resumen: { total: integraciones.length, configuradas, pendientes: integraciones.length - configuradas }
  });
};

// ---------- Write ----------
exports.crearPedido = (req, res) => {
  const r = pedidosSvc.crear({ ...req.body, canal: req.body.canal || "stand" }, { interno: true });
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.status(201).json(fmtPedido(r.pedido));
};

exports.estadoPedido = (req, res) => {
  const r = pedidosSvc.cambiarEstado(req.params.id, req.body.estado);
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.json(fmtPedido(r.pedido));
};

exports.cancelarPedido = (req, res) => {
  const r = pedidosSvc.cambiarEstado(req.params.id, "cancelado");
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.json(fmtPedido(r.pedido));
};

exports.pagoPedido = (req, res) => {
  const r = pedidosSvc.marcarPago(req.params.id, req.body || {});
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.json(fmtPedido(r.pedido));
};

function coleccion(nombre) {
  const d = store.cargar();
  if (!Array.isArray(d[nombre])) d[nombre] = [];
  return d[nombre];
}
function guardarY(res, cuerpo) {
  store.guardar();
  res.json(cuerpo);
}

// Bloquea la manipulacion de campos restringidos (id, rol, telefono, etc.).
function soloCampos(destino, origen, permitidos) {
  for (const campo of permitidos) {
    if (origen && origen[campo] !== undefined) destino[campo] = origen[campo];
  }
  return destino;
}

exports.crearProducto = (req, res) => {
  const b = req.body || {};
  if (!b.id || !b.nombre) return res.status(422).json({ error: "validacion", message: "Id y nombre son obligatorios." });
  const productos = coleccion("productos");
  if (productos.some((p) => p.id === b.id)) return res.status(422).json({ error: "duplicado", message: "Ese id ya existe." });
  productos.push({
    id: b.id, tipo: b.tipo || "individual", nombre: b.nombre, descripcion: b.descripcion || "",
    precio: Number(b.precio) || 0, emoji: b.emoji || "", orden: Number(b.orden) || productos.length + 1, activo: true
  });
  guardarY(res, { ok: true });
};

exports.actualizarProducto = (req, res) => {
  const p = coleccion("productos").find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Producto no encontrado." });
  soloCampos(p, req.body || {}, ["nombre", "descripcion", "precio", "tipo", "categoria", "emoji", "orden", "activo", "img", "logo", "desde", "tags"]);
  if (p.precio != null) p.precio = Math.max(0, Number(p.precio) || 0);
  guardarY(res, p);
};

exports.crearCupon = (req, res) => {
  const b = req.body || {};
  if (!b.codigo) return res.status(422).json({ error: "validacion", message: "El codigo es obligatorio." });
  const cupones = coleccion("cupones");
  if (cupones.some((c) => c.codigo.toUpperCase() === b.codigo.toUpperCase())) {
    return res.status(422).json({ error: "duplicado", message: "Ese cupon ya existe." });
  }
  cupones.push({ codigo: String(b.codigo).toUpperCase(), porcentaje: Number(b.porcentaje) || 0, activo: true });
  guardarY(res, { ok: true });
};

exports.actualizarCupon = (req, res) => {
  const c = coleccion("cupones").find((x) => x.codigo.toUpperCase() === String(req.params.codigo).toUpperCase());
  if (!c) return res.status(404).json({ error: "no_encontrado", message: "Cupon no encontrado." });
  soloCampos(c, req.body || {}, ["porcentaje", "activo"]);
  if (c.porcentaje != null) c.porcentaje = Math.max(0, Math.min(100, Number(c.porcentaje) || 0));
  guardarY(res, c);
};

exports.crearProveedor = (req, res) => {
  const b = req.body || {};
  if (!b.nombre) return res.status(422).json({ error: "validacion", message: "El nombre es obligatorio." });
  const proveedores = coleccion("proveedores");
  proveedores.push({ id: store.nuevoId("prov"), nombre: b.nombre, contacto: b.contacto || "", provee: b.provee || "", activo: true });
  guardarY(res, { ok: true });
};

exports.actualizarProveedor = (req, res) => {
  const p = coleccion("proveedores").find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Proveedor no encontrado." });
  soloCampos(p, req.body || {}, ["nombre", "contacto", "provee", "activo"]);
  guardarY(res, p);
};

exports.eliminarProveedor = (req, res) => {
  const d = store.cargar();
  d.proveedores = d.proveedores.filter((x) => x.id !== req.params.id);
  guardarY(res, { ok: true });
};

exports.crearTestimonio = (req, res) => {
  const b = req.body || {};
  if (!b.nombre || !b.texto) return res.status(422).json({ error: "validacion", message: "Nombre y texto son obligatorios." });
  const t = coleccion("testimonios");
  t.push({ id: store.nuevoId("t"), nombre: b.nombre, texto: b.texto, estrellas: Math.max(1, Math.min(5, Number(b.estrellas) || 5)), publicado: Boolean(b.publicado) });
  guardarY(res, { ok: true });
};

exports.actualizarTestimonio = (req, res) => {
  const t = coleccion("testimonios").find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: "no_encontrado", message: "Testimonio no encontrado." });
  soloCampos(t, req.body || {}, ["nombre", "texto", "estrellas", "publicado"]);
  if (t.estrellas != null) t.estrellas = Math.max(1, Math.min(5, Number(t.estrellas) || 5));
  guardarY(res, t);
};

exports.eliminarTestimonio = (req, res) => {
  const d = store.cargar();
  d.testimonios = d.testimonios.filter((x) => x.id !== req.params.id);
  guardarY(res, { ok: true });
};

exports.crearFaq = (req, res) => {
  const b = req.body || {};
  if (!b.pregunta || !b.respuesta) return res.status(422).json({ error: "validacion", message: "Pregunta y respuesta son obligatorias." });
  const f = coleccion("faqs");
  f.push({ id: store.nuevoId("f"), pregunta: b.pregunta, respuesta: b.respuesta, orden: Number(b.orden) || f.length + 1 });
  guardarY(res, { ok: true });
};

exports.actualizarFaq = (req, res) => {
  const f = coleccion("faqs").find((x) => x.id === req.params.id);
  if (!f) return res.status(404).json({ error: "no_encontrado", message: "Pregunta no encontrada." });
  soloCampos(f, req.body || {}, ["pregunta", "respuesta", "orden"]);
  guardarY(res, f);
};

exports.eliminarFaq = (req, res) => {
  const d = store.cargar();
  d.faqs = d.faqs.filter((x) => x.id !== req.params.id);
  guardarY(res, { ok: true });
};

exports.crearAgenda = (req, res) => {
  const b = req.body || {};
  if (!b.lugar || !b.fecha) return res.status(422).json({ error: "validacion", message: "Lugar y fecha son obligatorios." });
  const a = coleccion("agenda");
  a.push({ id: store.nuevoId("ag"), lugar: b.lugar, fecha: b.fecha, hora_ini: b.hora_ini || "", hora_fin: b.hora_fin || "", descripcion: b.descripcion || "" });
  guardarY(res, { ok: true });
};

exports.eliminarAgenda = (req, res) => {
  const d = store.cargar();
  d.agenda = d.agenda.filter((x) => x.id !== req.params.id);
  guardarY(res, { ok: true });
};

exports.crearGasto = (req, res) => {
  const b = req.body || {};
  if (!b.concepto || !(Number(b.monto) > 0)) return res.status(422).json({ error: "validacion", message: "Concepto y monto positivo son obligatorios." });
  const d = store.cargar();
  d.caja.movimientos.push({
    fecha: new Date().toISOString(), tipo: "gasto", concepto: b.concepto, monto: Math.round(Number(b.monto) * 100) / 100, pedido_id: null, metodo: "efectivo", creado_por: (req.usuario && req.usuario.nombre) || "admin"
  });
  guardarY(res, { ok: true });
};

exports.crearInventario = (req, res) => {
  const b = req.body || {};
  if (!b.id || !b.nombre) return res.status(422).json({ error: "validacion", message: "Id y nombre son obligatorios." });
  const inv = coleccion("inventario");
  if (inv.some((i) => i.id === b.id)) return res.status(422).json({ error: "duplicado", message: "Ese insumo ya existe." });
  inv.push({ id: b.id, nombre: b.nombre, unidad: b.unidad || "unidad", stock_actual: Number(b.stock_actual) || 0, stock_minimo: Number(b.stock_minimo) || 0 });
  guardarY(res, { ok: true });
};

exports.actualizarInventario = (req, res) => {
  const i = coleccion("inventario").find((x) => x.id === req.params.id);
  if (!i) return res.status(404).json({ error: "no_encontrado", message: "Insumo no encontrado." });
  if (req.body && req.body.stock_minimo != null) i.stock_minimo = Number(req.body.stock_minimo);
  guardarY(res, i);
};

exports.ajusteInventario = (req, res) => {
  const i = coleccion("inventario").find((x) => x.id === req.params.id);
  if (!i) return res.status(404).json({ error: "no_encontrado", message: "Insumo no encontrado." });
  const b = req.body || {};
  if (b.stock != null) i.stock_actual = Math.max(0, Number(b.stock));
  if (b.delta != null) i.stock_actual = Math.max(0, Number(i.stock_actual) + Number(b.delta));
  guardarY(res, i);
};

exports.guardarChecklist = (req, res) => {
  const d = store.cargar();
  const items = (req.body && req.body.items) || [];
  d.checklist = items.map((i) => ({ id: i.id || i.item_id, label: i.label || i.nombre, cantidad_texto: i.cantidad_texto || "", listo: Boolean(i.listo) }));
  guardarY(res, { ok: true, items: d.checklist });
};

const CLAVES_CONFIG = new Set([
  "stand", "horario", "whatsapp", "whatsappDisplay", "instagram", "moneda",
  "envio_gratis_desde", "niveles_picor"
]);

exports.guardarConfig = (req, res) => {
  const d = store.cargar();
  const b = req.body || {};
  Object.keys(b).forEach((k) => {
    if (CLAVES_CONFIG.has(k)) d.config[k] = b[k];
  });
  guardarY(res, d.config);
};

exports.crearUsuario = (req, res) => {
  const r = auth.crearUsuario({ nombre: req.body && req.body.nombre, pin: req.body && req.body.pin, rol: "staff" });
  if (!r.ok) return res.status(422).json({ error: r.code, message: r.message });
  res.status(201).json({ ok: true, usuario: r.usuario });
};

exports.actualizarUsuario = (req, res) => {
  const d = store.cargar();
  const u = d.usuarios.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: "no_encontrado", message: "Usuario no encontrado." });
  const b = req.body || {};
  if (b.pin) {
    if (!/^\d{4,6}$/.test(String(b.pin))) return res.status(422).json({ error: "pin_invalido", message: "El PIN debe tener 4 a 6 digitos." });
    const bcrypt = require("bcryptjs");
    u.pin = null;
    u.pin_hash = bcrypt.hashSync(String(b.pin), 10);
    u.bloqueado = false;
    auth.revocarSesiones(u.id);
  }
  if (b.activo != null) u.activo = Boolean(b.activo);
  guardarY(res, { ok: true });
};

exports.revocarUsuario = (req, res) => {
  const r = auth.revocarSesiones(req.params.id);
  if (!r.ok) return res.status(404).json({ error: r.code, message: r.message });
  res.json(r);
};

exports.reabrirTurno = (req, res) => {
  const d = store.cargar();
  if (!d.turnos[req.params.id]) return res.status(404).json({ error: "no_encontrado", message: "Turno no encontrado." });
  d.turnos[req.params.id] = { abierto: true, abierto_en: new Date().toISOString(), cerrado_en: null };
  guardarY(res, { ok: true });
};

exports.actualizarPostulacion = (req, res) => {
  const p = coleccion("postulaciones").find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: "no_encontrado", message: "Postulacion no encontrada." });
  const estados = ["nueva", "revisada", "contactada", "descartada"];
  if (req.body && req.body.estado) {
    if (!estados.includes(req.body.estado)) return res.status(422).json({ error: "estado_invalido", message: "Estado no permitido." });
    p.estado = req.body.estado;
  }
  guardarY(res, { ok: true });
};

exports.resolverIncidencia = (req, res) => {
  const i = coleccion("incidencias").find((x) => x.id === req.params.id);
  if (!i) return res.status(404).json({ error: "no_encontrado", message: "Incidencia no encontrada." });
  i.estado = "resuelta";
  i.resuelto_en = new Date().toISOString();
  guardarY(res, { ok: true });
};

exports.actualizarCliente = (req, res) => {
  const cl = coleccion("clientes").find((c) => String(c.telefono) === String(req.params.telefono));
  if (!cl) return res.status(404).json({ error: "no_encontrado", message: "Cliente no encontrado." });
  soloCampos(cl, req.body || {}, ["nombre", "direccion_habitual", "notas"]);
  guardarY(res, { ok: true });
};

exports.ESTADOS = ESTADOS;
