// Controlador de portales por rol (CommonJS). Solo lectura.
"use strict";

const store = require("../../../db/store");
const pedidosSvc = require("../../../modules/pedidos/pedidos");

const ROLES = {
  titular: { label: "Titular / Direccion", accent: "#FFC93C", modulos: ["resumen", "pedidos", "caja", "reportes", "clientes", "personal"] },
  operaciones: { label: "Operaciones", accent: "#3EE8C6", modulos: ["resumen", "pedidos", "agenda", "inventario", "personal"] },
  calidad: { label: "Calidad", accent: "#8AB872", modulos: ["resumen", "calidad", "pedidos", "proveedores"] },
  marketing: { label: "Marketing", accent: "#F2870F", modulos: ["resumen", "marketing", "contenido", "clientes"] },
  produccion: { label: "Produccion", accent: "#FF9F3D", modulos: ["resumen", "produccion", "inventario", "pedidos"] },
  proveedor: { label: "Proveedor", accent: "#C47A3C", modulos: ["resumen", "catalogo", "inventario", "calidad"] },
  afiliado: { label: "Afiliado / Distribuidor", accent: "#8CC43C", modulos: ["resumen", "catalogo", "pedidos", "caja"] },
  colaborador: { label: "Colaborador", accent: "#4ADE80", modulos: ["resumen", "agenda", "pedidos", "personal"] },
  cliente: { label: "Cliente", accent: "#3B82F6", modulos: ["resumen", "catalogo", "pedidos", "marketing"] }
};

function hoyClave() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function kpi(label, value, sub) {
  return sub ? { label, value, sub } : { label, value };
}
function money(n) {
  return "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);
}

function kpisRol(rol, d) {
  const hoy = hoyClave();
  const delDia = d.pedidos.filter((p) => String(p.fecha).slice(0, 10) === hoy);
  const ventas = d.pedidos.filter((p) => p.pagado).reduce((s, p) => s + Number(p.total || 0), 0);
  const stockBajo = d.inventario.filter((i) => i.stock_actual < i.stock_minimo).length;
  const abiertas = d.incidencias.filter((i) => i.estado === "abierta").length;

  switch (rol) {
    case "titular":
      return [kpi("Pedidos hoy", delDia.length), kpi("Ventas", money(ventas)), kpi("Stock bajo", stockBajo), kpi("Incidencias", abiertas)];
    case "operaciones":
      return [kpi("Pedidos hoy", delDia.length), kpi("En preparacion", delDia.filter((p) => p.estado === "en_preparacion").length), kpi("Listos", delDia.filter((p) => p.estado === "listo").length), kpi("Agenda hoy", d.agenda.filter((a) => a.fecha === hoy).length)];
    case "calidad":
      return [kpi("Incidencias abiertas", abiertas), kpi("Resueltas", d.incidencias.filter((i) => i.estado === "resuelta").length), kpi("Proveedores", d.proveedores.length), kpi("Calificacion media", d.calificaciones.length ? (d.calificaciones.reduce((s, c) => s + c.estrellas, 0) / d.calificaciones.length).toFixed(1) : "-")];
    case "marketing":
      return [kpi("Testimonios", d.testimonios.length), kpi("Publicados", d.testimonios.filter((t) => t.publicado).length), kpi("Preguntas", d.faqs.length), kpi("Clientes", d.clientes.length)];
    case "produccion":
      return [kpi("Insumos", d.inventario.length), kpi("Stock bajo", stockBajo), kpi("Pedidos hoy", delDia.length), kpi("Unidades", delDia.reduce((s, p) => s + (p.items || []).reduce((a, i) => a + Number(i.cantidad || 0), 0), 0))];
    case "proveedor":
      return [kpi("Insumos", d.inventario.length), kpi("Stock bajo", stockBajo), kpi("Productos", d.productos.length), kpi("Pedidos", d.pedidos.length)];
    case "afiliado":
      return [kpi("Productos activos", d.productos.filter((p) => p.activo).length), kpi("Pedidos", d.pedidos.length), kpi("Ventas", money(ventas)), kpi("Cupones", d.cupones.filter((c) => c.activo).length)];
    case "colaborador":
      return [kpi("Pedidos hoy", delDia.length), kpi("Turnos abiertos", Object.values(d.turnos).filter((t) => t.abierto).length), kpi("Agenda hoy", d.agenda.filter((a) => a.fecha === hoy).length), kpi("Incidencias", abiertas)];
    case "cliente":
    default:
      return [kpi("Productos", d.productos.filter((p) => p.activo).length), kpi("Combos", d.productos.filter((p) => p.activo && p.tipo === "combos").length), kpi("Promos", d.cupones.filter((c) => c.activo).length), kpi("Testimonios", d.testimonios.filter((t) => t.publicado).length)];
  }
}

function resumenRol(rol, d) {
  const textos = {
    titular: "Vista global del negocio: pedidos, ventas, caja y equipo en un solo lugar.",
    operaciones: "Coordinacion diaria de pedidos, agenda del stand e insumos.",
    calidad: "Seguimiento de incidencias, calificaciones y desempeno de proveedores.",
    marketing: "Contenido del sitio publico, testimonios y base de clientes.",
    produccion: "Consumo de insumos, mermas y niveles de stock por producto.",
    proveedor: "Catalogo, inventario disponible y estado de calidad.",
    afiliado: "Catalogo B2B, pedidos y cuenta corriente del distribuidor.",
    colaborador: "Agenda, pedidos asignados y estado del turno.",
    cliente: "Catalogo, historial de pedidos y promociones vigentes."
  };
  return textos[rol] || "";
}

function modulo(rol, mod, d) {
  const hoy = hoyClave();
  const map = {
    pedidos: () => ({
      items: pedidosSvc.listar({}).map((p) => ({
        codigo: p.id, cliente: p.cliente.nombre, estado: p.estado, total: p.total, fecha: String(p.fecha).slice(0, 10)
      }))
    }),
    catalogo: () => ({
      items: d.productos.map((p) => ({ id: p.id, nombre: p.nombre, categoria: p.tipo, precio: p.precio, activo: p.activo ? "si" : "no" }))
    }),
    inventario: () => ({
      items: d.inventario.map((i) => ({ insumo: i.nombre, stock: i.stock_actual, minimo: i.stock_minimo, unidad: i.unidad, estado: i.stock_actual < i.stock_minimo ? "bajo" : "ok" }))
    }),
    clientes: () => ({
      items: d.clientes.map((c) => ({ telefono: c.telefono, nombre: c.nombre, pedidos: d.pedidos.filter((p) => p.cliente.telefono === c.telefono).length }))
    }),
    proveedores: () => ({
      items: d.proveedores.map((p) => ({ nombre: p.nombre, contacto: p.contacto, provee: p.provee, activo: p.activo ? "si" : "no" }))
    }),
    caja: () => {
      const movs = d.caja.movimientos.slice(0, 60);
      return { items: movs.map((m) => ({ fecha: String(m.fecha).slice(0, 10), concepto: m.concepto, tipo: m.tipo, monto: m.monto })) };
    },
    reportes: () => ({
      kpis: [kpi("Pedidos", d.pedidos.length), kpi("Ventas", money(d.pedidos.filter((p) => p.pagado).reduce((s, p) => s + p.total, 0))), kpi("Ticket medio", money(d.pedidos.length ? d.pedidos.filter((p) => p.pagado).reduce((s, p) => s + p.total, 0) / Math.max(1, d.pedidos.filter((p) => p.pagado).length) : 0))],
      items: d.productos.slice(0, 10).map((p) => ({ producto: p.nombre, precio: p.precio, activo: p.activo ? "si" : "no" }))
    }),
    calidad: () => ({
      tarjetas: [
        ...d.incidencias.map((i) => ({ titulo: i.descripcion, descripcion: "Incidencia " + i.estado, meta: String(i.fecha).slice(0, 10), estado: i.estado })),
        ...d.calificaciones.slice(0, 6).map((c) => ({ titulo: c.cliente + " · " + c.pedido, descripcion: c.comentario || "Sin comentario", meta: String(c.fecha).slice(0, 10), estado: c.estrellas + "/5" }))
      ]
    }),
    marketing: () => ({
      tarjetas: d.testimonios.map((t) => ({ titulo: t.nombre, descripcion: t.texto, meta: t.estrellas + "/5", estado: t.publicado ? "publicado" : "oculto" }))
    }),
    contenido: () => ({
      tarjetas: [
        ...d.testimonios.map((t) => ({ titulo: "Testimonio · " + t.nombre, descripcion: t.texto, meta: t.estrellas + "/5", estado: t.publicado ? "publicado" : "oculto" })),
        ...d.faqs.map((f) => ({ titulo: "FAQ · " + f.pregunta, descripcion: f.respuesta, meta: "#" + f.orden, estado: "publicado" }))
      ]
    }),
    produccion: () => ({
      kpis: [kpi("Insumos", d.inventario.length), kpi("Bajo minimo", d.inventario.filter((i) => i.stock_actual < i.stock_minimo).length)],
      items: d.inventario.map((i) => ({ insumo: i.nombre, disponible: i.stock_actual, unidad: i.unidad, minimo: i.stock_minimo }))
    }),
    personal: () => ({
      items: d.usuarios.map((u) => {
        const t = d.turnos[u.id];
        return { nombre: u.nombre, rol: u.rol, activo: u.activo ? "si" : "no", turno: t ? (t.abierto ? "abierto" : "cerrado") : "-" };
      })
    }),
    agenda: () => ({
      items: d.agenda.map((a) => ({ fecha: a.fecha, lugar: a.lugar, desde: a.hora_ini, hasta: a.hora_fin, descripcion: a.descripcion }))
    })
  };
  return map[mod] ? map[mod]() : null;
}

exports.resumen = (req, res) => {
  const rol = req.params.rol;
  const def = ROLES[rol];
  if (!def) return res.status(404).json({ error: "no_encontrado", message: "Portal desconocido." });
  const d = store.cargar();
  res.json({ rol, label: def.label, accent: def.accent, kpis: kpisRol(rol, d), resumen: resumenRol(rol, d), modulos: def.modulos });
};

exports.modulo = (req, res) => {
  const rol = req.params.rol;
  const mod = req.params.modulo;
  const def = ROLES[rol];
  if (!def) return res.status(404).json({ error: "no_encontrado", message: "Portal desconocido." });
  if (!def.modulos.includes(mod)) return res.status(403).json({ error: "sin_permiso", message: "Modulo no disponible para este rol." });
  const d = store.cargar();
  const datos = modulo(rol, mod, d);
  if (!datos) return res.status(404).json({ error: "no_encontrado", message: "Modulo desconocido." });
  res.json({ modulo: mod, titulo: mod, kpis: datos.kpis || kpisRol(rol, d), items: datos.items, tarjetas: datos.tarjetas });
};

exports.ROLES = ROLES;
exports.hoyClave = hoyClave;
