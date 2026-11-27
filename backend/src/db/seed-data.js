// Datos iniciales de la plataforma (CommonJS).
// Todo se genera de forma determinista a partir del catalogo real (11 productos / 3 combos).
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.resolve(__dirname, "..", "..", "..");
const MENU = JSON.parse(fs.readFileSync(path.join(RAIZ, "packages", "shared", "data", "catalogos", "menu.json"), "utf8"));

function hoyISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function iso(horasAtras = 0) {
  return new Date(Date.now() - horasAtras * 3600 * 1000).toISOString();
}
function hoy(horas, minutos = 0) {
  const d = new Date();
  d.setHours(horas, minutos, 0, 0);
  return d.toISOString();
}

function productos() {
  return MENU.products.map((p, i) => ({
    id: p.id,
    tipo: p.categoria,
    nombre: p.nombre,
    descripcion: p.descripcion || "",
    precio: p.precio,
    emoji: "",
    orden: i + 1,
    activo: p.id !== "gomitas-colastina",
    img: p.img || "",
    logo: p.logo || ""
  }));
}

const INVENTARIO = [
  { id: "mango", nombre: "Mango", unidad: "kg", stock_actual: 18, stock_minimo: 8 },
  { id: "sandia", nombre: "Sandia", unidad: "kg", stock_actual: 12, stock_minimo: 6 },
  { id: "pina", nombre: "Pina", unidad: "kg", stock_actual: 9, stock_minimo: 6 },
  { id: "fresa", nombre: "Fresa", unidad: "kg", stock_actual: 5, stock_minimo: 4 },
  { id: "uva", nombre: "Uva", unidad: "kg", stock_actual: 7, stock_minimo: 4 },
  { id: "gomitas", nombre: "Gomitas Grissly", unidad: "funda", stock_actual: 24, stock_minimo: 10 },
  { id: "chamoy", nombre: "Chamoy casero", unidad: "litro", stock_actual: 3, stock_minimo: 4 },
  { id: "tajin", nombre: "Tajin limon", unidad: "frasco", stock_actual: 11, stock_minimo: 6 },
  { id: "vasos", nombre: "Vasos 16oz", unidad: "ciento", stock_actual: 6, stock_minimo: 4 },
  { id: "charolas", nombre: "Charolas", unidad: "unidad", stock_actual: 40, stock_minimo: 25 },
  { id: "empaques", nombre: "Empaques / fundas", unidad: "ciento", stock_actual: 3, stock_minimo: 5 }
];

const CHECKLIST = [
  { id: "stand-limpio", label: "Stand limpio y montado", listo: true },
  { id: "fruta-cortada", label: "Fruta cortada del dia", listo: true },
  { id: "chamoy", label: "Chamoy casero preparado", listo: false },
  { id: "gomitas", label: "Gomitas surtidas abastecidas", listo: true },
  { id: "caja", label: "Caja chica y vuelto", listo: false },
  { id: "insumos", label: "Insumos de limpieza", listo: true }
];

const PROVEEDORES = [
  { id: "prov-mercado", nombre: "Mercado San Roque", contacto: "09 9111 2222", provee: "Fruta fresca", activo: true },
  { id: "prov-dulces", nombre: "Dulces Andinos", contacto: "09 8333 4444", provee: "Gomitas Grissly", activo: true },
  { id: "prov-empaques", nombre: "Empaques Quito", contacto: "09 7555 6666", provee: "Vasos y charolas", activo: true },
  { id: "prov-chamoy", nombre: "Chamoy La Abuela", contacto: "09 6777 8888", provee: "Chamoy y chiles", activo: false }
];

const CUPONES = [
  { codigo: "WUAU10", porcentaje: 10, activo: true },
  { codigo: "FERIA15", porcentaje: 15, activo: true },
  { codigo: "NAVIDAD20", porcentaje: 20, activo: false }
];

const TESTIMONIOS = [
  { id: "t-1", nombre: "Andrea C.", texto: "La Fruti Chelada es adictiva. Fruta fresca y el chamoy en su punto.", estrellas: 5, publicado: true },
  { id: "t-2", nombre: "Luis P.", texto: "Pedimos la Charola Familiar para el cumple y quedo perfecta.", estrellas: 5, publicado: true },
  { id: "t-3", nombre: "Melissa V.", texto: "El nivel fuego es de verdad. Volveria solo por las gomitas.", estrellas: 4, publicado: true }
];

const FAQS = [
  { id: "f-1", pregunta: "Cual es el nivel de picor mas suave?", respuesta: "Sin picor es apto para ninos y no lleva chile. Suave ya tiene un toque de chamoy.", orden: 1 },
  { id: "f-2", pregunta: "Hacen entregas a domicilio?", respuesta: "Si, en Quito Norte, Quito Sur y Valle de los Chillos / Cumbaya. Tambien puedes retirar en tienda.", orden: 2 },
  { id: "f-3", pregunta: "Cuanto demora un pedido?", respuesta: "Entre 25 y 45 minutos segun la zona. Te enviamos el codigo WW para seguirlo en linea.", orden: 3 }
];

const AGENDA = [
  { id: "ag-1", lugar: "Parque La Carolina", fecha: hoyISO(), hora_ini: "11:00", hora_fin: "16:00", descripcion: "Stand principal" },
  { id: "ag-2", lugar: "Feria Cumbaya", fecha: hoyISO(), hora_ini: "17:00", hora_fin: "21:00", descripcion: "Feria nocturna" }
];

function clientes() {
  return [
    { telefono: "0991234567", nombre: "Andrea Cevallos", direccion_habitual: "Av. Amazonas N34-120", notas: "Sin cebolla", creado: iso(240) },
    { telefono: "0987654321", nombre: "Luis Pinto", direccion_habitual: "Cumbaya, calle principal", notas: "", creado: iso(200) },
    { telefono: "0977001122", nombre: "Melissa Vera", direccion_habitual: "La Floresta", notas: "Prefiere nivel medio", creado: iso(96) }
  ];
}

function pedido(id, horasAtras, cliente, items, estado, canal, tipoEntrega, pagado, metodo, calificacion) {
  const lista = items.map(([prodId, qty]) => {
    const p = MENU.products.find((x) => x.id === prodId);
    return { id: prodId, nombre: p.nombre, cantidad: qty, precio: p.precio, picor: "medio", extras: [] };
  });
  const subtotal = lista.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const envio = tipoEntrega === "retiro" ? 0 : tipoEntrega === "domicilio" ? 1.75 : 0;
  return {
    id,
    fecha: iso(horasAtras),
    cliente,
    items: lista,
    subtotal: Math.round(subtotal * 100) / 100,
    envio,
    total: Math.round((subtotal + envio) * 100) / 100,
    estado,
    canal,
    tipo_entrega: tipoEntrega,
    pagado,
    metodo_pago: pagado ? metodo : null,
    calificacion: calificacion || null,
    historial: [{ fecha: iso(horasAtras), estado, nota: "Pedido creado" }]
  };
}

function pedidos(cl) {
  return [
    pedido("WW-1027", 1, cl[0], [["combo-fruti", 1], ["combo-gomi", 1]], "nuevo", "whatsapp", "domicilio", false, null, null),
    pedido("WW-1026", 2, cl[1], [["charola-tropical", 1]], "en_preparacion", "sitio_web", "retiro", true, "efectivo", null),
    pedido("WW-1025", 4, cl[2], [["combo-special", 1], ["maracuya-chelada", 2]], "listo", "whatsapp", "domicilio", true, "transferencia", null),
    pedido("WW-1024", 6, cl[0], [["mango-uva", 2]], "entregado", "stand", "retiro", true, "efectivo", 5),
    pedido("WW-1023", 26, cl[1], [["charola-familiar", 1], ["arma-el-tuyo", 2]], "entregado", "sitio_web", "domicilio", true, "tarjeta", 5),
    pedido("WW-1022", 30, cl[2], [["pina-gusanitos", 1]], "entregado", "whatsapp", "retiro", true, "efectivo", 4),
    pedido("WW-1021", 50, cl[0], [["combo-gomi", 3]], "entregado", "stand", "retiro", true, "efectivo", 5),
    pedido("WW-1020", 54, cl[1], [["maracuya-limon", 1]], "cancelado", "whatsapp", "domicilio", false, null, null)
  ];
}

function usuarios() {
  return [
    { id: "u-admin", nombre: "Mary Cruz", usuario: "admin", rol: "admin", activo: true, pin: null, creado: iso(1000) },
    { id: "u-staff-1", nombre: "Staff Prueba", usuario: null, rol: "staff", activo: true, pin: "7391", creado: iso(900) },
    { id: "u-staff-2", nombre: "Carlos Reparto", usuario: null, rol: "staff", activo: true, pin: "1234", creado: iso(700) }
  ];
}

function turnos() {
  return {
    "u-staff-1": { abierto: true, abierto_en: hoy(9, 0), cerrado_en: null },
    "u-staff-2": { abierto: false, abierto_en: hoy(8, 0), cerrado_en: hoy(14, 30) }
  };
}

function incidencias() {
  return [
    { id: "inc-1", descripcion: "Falta chamoy en el stand 1", estado: "abierta", fecha: iso(3), pedido_id: null, por: "Staff Prueba" },
    { id: "inc-2", descripcion: "Cliente reclama envio frio (WW-1019)", estado: "abierta", fecha: iso(20), pedido_id: "WW-1019", por: "Staff Prueba" },
    { id: "inc-3", descripcion: "Se daño un vaso durante el montaje", estado: "resuelta", fecha: iso(48), pedido_id: null, por: "Carlos Reparto" }
  ];
}

function postulaciones() {
  return [
    { id: "post-1", nombre: "Daniela Mora", telefono: "0966001122", puesto: "Atencion en stand", estado: "nueva", fecha: iso(5) },
    { id: "post-2", nombre: "Jose Andrade", telefono: "0955003322", puesto: "Reparto", estado: "nueva", fecha: iso(28) },
    { id: "post-3", nombre: "Karen Solis", telefono: "0944005566", puesto: "Cocina", estado: "revisada", fecha: iso(52) }
  ];
}

function cajaDe(pedidosLista) {
  const movimientos = [];
  for (const p of pedidosLista) {
    if (p.pagado) {
      movimientos.push({ fecha: p.fecha, tipo: "ingreso", concepto: "Pedido " + p.id, monto: p.total, pedido_id: p.id, metodo: p.metodo_pago || "efectivo" });
    }
  }
  movimientos.push({ fecha: iso(8), tipo: "gasto", concepto: "Compra de fruta", monto: 12.5, pedido_id: null, metodo: "efectivo" });
  movimientos.push({ fecha: iso(9), tipo: "gasto", concepto: "Hielo y fundas", monto: 4.25, pedido_id: null, metodo: "efectivo" });
  return { movimientos };
}

function configPublica() {
  return {
    stand: "Parque La Carolina",
    horario: MENU.meta.horario,
    whatsapp: MENU.meta.whatsapp,
    whatsappDisplay: MENU.meta.whatsappDisplay,
    instagram: MENU.meta.instagram,
    moneda: MENU.meta.moneda,
    envio_gratis_desde: 15,
    niveles_picor: MENU.picor.map((p) => ({ id: p.id, label: p.label, precio: p.precio }))
  };
}

function actividad() {
  return [
    { fecha: iso(1), portal: "admin", texto: "Pedido WW-1027 creado desde WhatsApp" },
    { fecha: iso(2), portal: "staff", texto: "Staff Prueba abrio turno" },
    { fecha: iso(4), portal: "admin", texto: "Pedido WW-1025 paso a listo" },
    { fecha: iso(6), portal: "sitio", texto: "Testimonio de Andrea C. publicado" }
  ];
}

function seed() {
  const cl = clientes();
  const ps = pedidos(cl);
  return {
    version: 1,
    generado: iso(0),
    menu: MENU,
    productos: productos(),
    inventario: INVENTARIO.map((x) => ({ ...x })),
    checklist: CHECKLIST.map((x) => ({ ...x })),
    proveedores: PROVEEDORES.map((x) => ({ ...x })),
    cupones: CUPONES.map((x) => ({ ...x })),
    testimonios: TESTIMONIOS.map((x) => ({ ...x })),
    faqs: FAQS.map((x) => ({ ...x })),
    agenda: AGENDA.map((x) => ({ ...x })),
    reservas: [],
    clientes: cl,
    pedidos: ps,
    usuarios: usuarios(),
    turnos: turnos(),
    incidencias: incidencias(),
    postulaciones: postulaciones(),
    caja: cajaDe(ps),
    config: configPublica(),
    calificaciones: ps.filter((p) => p.calificacion).map((p) => ({ pedido: p.id, cliente: p.cliente.nombre, estrellas: p.calificacion, fecha: p.fecha })),
    actividad: actividad(),
    archivos: []
  };
}

module.exports = { seed, MENU, hoyISO };
