// Servicio de pedidos (CommonJS): creacion, estados, pagos, reservas y calificacion.
"use strict";

const crypto = require("node:crypto");
const config = require("../../config");
const store = require("../../db/store");
const precios = require("./precios");
const { ESTADOS } = require("./estados");
const { texto: limpiar } = require("../../utils/sanitizar");

function siguienteCodigo(d) {
  const numeros = d.pedidos
    .map((p) => String(p.id).replace(/\D/g, ""))
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n));
  const max = numeros.length ? Math.max(...numeros) : 1027;
  return "WW-" + (max + 1);
}

function buscar(codigo) {
  const d = store.cargar();
  return d.pedidos.find((p) => String(p.id).toUpperCase() === String(codigo).toUpperCase()) || null;
}

function listar({ estado, q, desde, hasta } = {}) {
  const d = store.cargar();
  let lista = d.pedidos.slice();
  if (estado) lista = lista.filter((p) => p.estado === estado);
  if (q) {
    const t = String(q).toLowerCase();
    lista = lista.filter((p) =>
      String(p.id).toLowerCase().includes(t) ||
      (p.cliente && String(p.cliente.nombre).toLowerCase().includes(t)) ||
      (p.cliente && String(p.cliente.telefono).includes(t))
    );
  }
  if (desde) lista = lista.filter((p) => p.fecha.slice(0, 10) >= desde);
  if (hasta) lista = lista.filter((p) => p.fecha.slice(0, 10) <= hasta);
  return lista.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

function portelefono(telefono) {
  const d = store.cargar();
  return d.pedidos.filter((p) => p.cliente && String(p.cliente.telefono).replace(/\D/g, "") === String(telefono).replace(/\D/g, ""));
}

function estadoPorMetodo(metodo, canal) {
  // Solo el kiosco POS cobra al instante. Un pedido manual "stand" espera a
  // que el admin marque pagado.
  const pos = canal === "pos";
  if (metodo === "efectivo") return pos ? "en_preparacion" : "pendiente_confirmacion";
  if (metodo === "tarjeta") return pos ? "en_preparacion" : "pendiente_pago";
  if (metodo === "transferencia") return "pendiente_comprobante";
  return "pendiente_confirmacion";
}

function crear(entrada, opciones = {}) {
  const d = store.cargar();
  if (!entrada || typeof entrada !== "object") return { ok: false, code: "pedido_invalido", message: "Pedido invalido." };

  const cliente = entrada.cliente || {};
  const nombre = limpiar(entrada.nombre || cliente.nombre || "", 80);
  const telefono = String(entrada.telefono || cliente.telefono || "").replace(/\s+/g, "");
  if (nombre.length < 3) return { ok: false, code: "nombre_invalido", message: "El nombre es obligatorio." };
  if (!/^\d{9,10}$/.test(telefono)) return { ok: false, code: "telefono_invalido", message: "El telefono no es valido. Ejemplo: 0991234567." };

  const crudas = Array.isArray(entrada.items) ? entrada.items : Array.isArray(entrada.productos) ? entrada.productos : [];
  const lineas = crudas.map((i) => ({
    id: i && i.id !== undefined ? i.id : i && i.producto_id,
    qty: i && i.qty !== undefined ? i.qty : i && i.cantidad,
    picor: i && i.picor,
    extras: i && i.extras,
    nota: i && i.nota
  }));

  const entrega = entrada.entrega || {};
  const pago = entrada.pago || {};

  const TIPOS = ["recoger", "domicilio", "evento"];
  const aliasTipo = { retiro: "recoger", delivery: "domicilio", recoger: "recoger", domicilio: "domicilio", evento: "evento" };
  const tipoCrudo = entrada.tipo_entrega || entrega.tipo;
  const tipoEntrega = TIPOS.includes(tipoCrudo) ? tipoCrudo : aliasTipo[tipoCrudo] || "recoger";
  const zonaMap = { recoger: "retiro", domicilio: "quito-norte", evento: "retiro" };
  const zona = entrada.zona || entrega.zonaId || zonaMap[tipoEntrega];
  const direccion = limpiar(entrada.direccion || entrega.direccion || cliente.direccion || "", 240);

  if (tipoEntrega === "domicilio" && direccion.length < 6) {
    return { ok: false, code: "direccion_invalida", message: "Para delivery necesitamos una direccion." };
  }

  const calculo = precios.calcularResumen(lineas, d.menu, zona);
  if (!calculo.ok) return calculo;

  let resumen = calculo;
  let cupon = null;
  if (entrada.cupon) {
    cupon = d.cupones.find((c) => String(c.codigo).toUpperCase() === String(entrada.cupon).toUpperCase() && c.activo);
    if (!cupon) return { ok: false, code: "cupon_invalido", message: "Ese cupon no existe o no esta activo." };
    resumen = precios.aplicarCupon(calculo, cupon.porcentaje);
  }

  const metodo = String(pago.metodo || entrada.metodo_pago || entrada.metodo || "whatsapp");
  if (!precios.METODOS_PAGO.includes(metodo)) {
    return { ok: false, code: "metodo_pago_invalido", message: "Metodo de pago no soportado." };
  }
  const canal = String(entrada.canal || "web");
  const pos = canal === "pos";
  if (metodo === "efectivo" && !["pos", "stand"].includes(canal)) {
    return { ok: false, code: "efectivo_solo_pos", message: "El efectivo solo se acepta en el POS o en el stand." };
  }

  // Solo un flujo interno (admin) puede fijar estado o marcar pagado manualmente.
  // El cliente web nunca puede declarar su pedido como pagado.
  const interno = opciones.interno === true;
  let estado = interno && entrada.estado && ESTADOS.includes(entrada.estado)
    ? entrada.estado
    : estadoPorMetodo(metodo, canal);

  // Un pedido manual del admin sin pago ni metodo explicito entra como "nuevo".
  if (interno && !entrada.estado && !entrada.pagado && !entrada.metodo && !entrada.metodo_pago && !(entrada.pago && entrada.pago.metodo)) {
    estado = "nuevo";
  }

  const pagadoManual = interno && entrada.pagado === true;
  const pagadoPos = pos && metodo !== "transferencia";
  const estaPagado = pagadoManual || pagadoPos;
  if (interno && pagadoManual && ["pendiente_confirmacion", "pendiente_pago", "pendiente_comprobante"].includes(estado)) {
    estado = "en_preparacion";
  }

  const ahora = new Date().toISOString();

  const pedido = {
    id: siguienteCodigo(d),
    fecha: ahora,
    cliente: { nombre, telefono, direccion, email: limpiar(cliente.email || "", 120), cedula: limpiar(cliente.cedula || "", 20) },
    items: resumen.items.map((i) => ({
      producto_id: i.id,
      id: i.id,
      nombre: i.nombre,
      cantidad: i.qty,
      qty: i.qty,
      precio: i.precioUnitario,
      precio_unitario: i.precioUnitario,
      picor: i.picor,
      extras: i.extras,
      nota: limpiar(i.nota || "", 240)
    })),
    subtotal: resumen.subtotal,
    envio: resumen.envio,
    descuento: resumen.descuento || 0,
    cupon: cupon ? cupon.codigo : null,
    total: resumen.total,
    estado,
    canal,
    tipo_entrega: tipoEntrega,
    zona: resumen.entrega.id,
    pagado: estaPagado,
    metodo_pago: estaPagado ? (entrada.metodo_pago || metodo) : null,
    pago: null,
    comprobante: null,
    nota: limpiar(entrada.nota || entrada.notas || entrega.notas || entrada.mensaje || "", 500),
    entrega_detalle: {
      referencia: limpiar(entrega.referencia || "", 240),
      lat: entrega.lat != null ? entrega.lat : null,
      lng: entrega.lng != null ? entrega.lng : null,
      fecha: entrega.fecha || "",
      horario: entrega.horario || ""
    },
    historial: [{ fecha: ahora, estado, nota: "Pedido creado", cambiado_por: "sistema", cambiado_en: ahora }]
  };

  d.pedidos.unshift(pedido);

  // Cliente (alta o actualizacion por telefono). No se pisa la direccion habitual.
  let cl = d.clientes.find((c) => String(c.telefono).replace(/\D/g, "") === telefono.replace(/\D/g, ""));
  if (!cl) {
    cl = { telefono, nombre, direccion_habitual: pedido.cliente.direccion || null, notas: null, creado: ahora };
    d.clientes.push(cl);
  } else if (!cl.nombre) {
    cl.nombre = nombre;
  }

  if (pedido.pagado) {
    d.caja.movimientos.push({
      fecha: ahora,
      tipo: "ingreso",
      concepto: "Pedido " + pedido.id,
      monto: pedido.total,
      pedido_id: pedido.id,
      metodo: pedido.metodo_pago
    });
  }

  store.registrarActividad(canal === "pos" || canal === "stand" ? "pos" : "sitio", "Pedido " + pedido.id + " creado (" + canal + ")");
  store.guardar();

  const textoWhatsApp =
    "Nuevo pedido " + pedido.id + "\nCliente: " + pedido.cliente.nombre + " - " + pedido.cliente.telefono +
    "\nTotal: $" + Number(pedido.total || 0).toFixed(2) + "\nMetodo: " + metodo;
  try {
    const whatsapp = require("../tienda/whatsapp");
    Promise.resolve(whatsapp.notificarNegocio(textoWhatsApp)).catch(() => {});
  } catch (e) {
    /* la notificacion es opcional */
  }

  return {
    ok: true,
    pedido,
    whatsapp: "https://wa.me/" + String(config.tienda.whatsapp).replace(/\D/g, "") +
      "?text=" + encodeURIComponent("Hola, quiero confirmar mi pedido " + pedido.id + " por $" + pedido.total.toFixed(2))
  };
}

function crearReserva(entrada = {}) {
  const d = store.cargar();
  const nombre = limpiar(entrada.nombre || "", 80);
  const telefono = String(entrada.telefono || "").replace(/[^\d]/g, "");
  const fecha = String(entrada.fecha || "").trim();

  if (nombre.length < 2) return { ok: false, code: "nombre_invalido", message: "Escribe tu nombre." };
  if (telefono.length < 7) return { ok: false, code: "telefono_invalido", message: "Escribe un telefono valido." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, code: "fecha_invalida", message: "Elige una fecha valida." };
  const hoy = new Date().toISOString().slice(0, 10);
  if (fecha < hoy) return { ok: false, code: "fecha_invalida", message: "La fecha no puede estar en el pasado." };

  if (!Array.isArray(d.reservas)) d.reservas = [];
  const reserva = {
    id: "AG-" + crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase(),
    creado: new Date().toISOString(),
    nombre,
    telefono,
    fecha,
    horario: limpiar(entrada.horario || "", 40),
    tipo: limpiar(entrada.tipo || "Pedido para evento", 60),
    combo: limpiar(entrada.combo || "", 80),
    personas: Math.max(1, Math.min(500, Math.trunc(Number(entrada.personas)) || 1)),
    direccion: limpiar(entrada.direccion || "", 240),
    detalles: limpiar(entrada.detalles || "", 500),
    estado: "pendiente_confirmacion"
  };
  d.reservas.unshift(reserva);
  store.registrarActividad("tienda", "Reserva " + reserva.id + " para " + reserva.fecha);
  store.guardar();

  const mensaje = "Hola Mr. WuauWuau! Quiero reservar para " + reserva.fecha + " (" + (reserva.horario || "por definir") + ")." +
    "\nTipo: " + reserva.tipo + "\nCombo: " + (reserva.combo || "por definir") +
    "\nPersonas: " + reserva.personas + "\nDireccion: " + (reserva.direccion || "por definir") +
    "\nDetalles: " + (reserva.detalles || "sin detalles") + "\nReserva: " + reserva.id +
    "\nContacto: " + reserva.nombre + " - " + reserva.telefono;

  return {
    ok: true,
    reserva,
    whatsapp: "https://wa.me/" + String(config.tienda.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent(mensaje)
  };
}

function cambiarEstado(codigo, estado) {
  const d = store.cargar();
  const p = buscar(codigo);
  if (!p) return { ok: false, code: "no_encontrado", message: "Pedido no encontrado." };
  if (!ESTADOS.includes(estado)) return { ok: false, code: "estado_invalido", message: "Estado desconocido: " + estado };
  p.estado = estado;
  p.historial.push({ fecha: new Date().toISOString(), estado, nota: "Cambio de estado", cambiado_por: "admin", cambiado_en: new Date().toISOString() });
  if (estado === "entregado" && !p.pagado) {
    p.pagado = true;
    p.metodo_pago = p.metodo_pago || "efectivo";
    d.caja.movimientos.push({ fecha: new Date().toISOString(), tipo: "ingreso", concepto: "Pedido " + p.id, monto: p.total, pedido_id: p.id, metodo: p.metodo_pago });
  }
  if (estado === "cancelado" && p.pagado) {
    p.pagado = false;
    d.caja.movimientos.push({ fecha: new Date().toISOString(), tipo: "gasto", concepto: "Anulacion " + p.id, monto: p.total, pedido_id: p.id, metodo: p.metodo_pago });
  }
  store.registrarActividad("admin", "Pedido " + p.id + " paso a " + estado);
  store.guardar();
  return { ok: true, pedido: p };
}

function marcarPago(codigo, { pagado = true, metodo = "efectivo" } = {}) {
  const d = store.cargar();
  const p = buscar(codigo);
  if (!p) return { ok: false, code: "no_encontrado", message: "Pedido no encontrado." };
  if (pagado && !p.pagado) {
    p.pagado = true;
    p.metodo_pago = metodo;
    d.caja.movimientos.push({ fecha: new Date().toISOString(), tipo: "ingreso", concepto: "Pedido " + p.id, monto: p.total, pedido_id: p.id, metodo });
  } else if (!pagado && p.pagado) {
    p.pagado = false;
    d.caja.movimientos.push({ fecha: new Date().toISOString(), tipo: "gasto", concepto: "Anulacion " + p.id, monto: p.total, pedido_id: p.id, metodo: p.metodo_pago });
    p.metodo_pago = null;
  }
  store.registrarActividad("admin", "Pedido " + p.id + (pagado ? " marcado pagado" : " marcado impago"));
  store.guardar();
  return { ok: true, pedido: p };
}

function calificar(codigo, { estrellas, texto } = {}) {
  const d = store.cargar();
  const p = buscar(codigo);
  if (!p) return { ok: false, code: "no_encontrado", message: "Pedido no encontrado." };
  if (p.calificacion) return { ok: false, code: "ya_calificado", message: "Este pedido ya fue calificado." };
  const n = Math.max(1, Math.min(5, Number(estrellas) || 0));
  p.calificacion = n;
  p.calificacion_texto = String(texto || "").slice(0, 300);
  d.calificaciones.unshift({ pedido: p.id, cliente: p.cliente.nombre, estrellas: n, fecha: new Date().toISOString() });
  store.guardar();
  return { ok: true, pedido: p };
}

function resumenDia() {
  const d = store.cargar();
  const hoy = new Date().toISOString().slice(0, 10);
  const delDia = d.pedidos.filter((p) => p.fecha.slice(0, 10) === hoy);
  const pagados = delDia.filter((p) => p.pagado);
  return {
    pedidos: delDia.length,
    pendientes: delDia.filter((p) => p.estado === "nuevo" || p.estado === "pendiente_confirmacion").length,
    preparando: delDia.filter((p) => p.estado === "en_preparacion").length,
    listos: delDia.filter((p) => p.estado === "listo").length,
    entregados: delDia.filter((p) => p.estado === "entregado").length,
    cancelados: delDia.filter((p) => p.estado === "cancelado").length,
    ventas: Math.round(pagados.reduce((s, p) => s + p.total, 0) * 100) / 100,
    ticket: pagados.length ? Math.round((pagados.reduce((s, p) => s + p.total, 0) / pagados.length) * 100) / 100 : 0,
    comprobantes_pendientes: d.pedidos.filter((p) => p.estado === "pendiente_comprobante" || p.estado === "comprobante_enviado").length
  };
}

module.exports = {
  ESTADOS,
  crear,
  crearReserva,
  buscar,
  listar,
  portelefono,
  cambiarEstado,
  marcarPago,
  calificar,
  resumenDia,
  siguienteCodigo
};
