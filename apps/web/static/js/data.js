/* DATA — datos de ejemplo por página/módulo/persona.
   Equivalente estático de los endpoints de backend + scripts/seed.py (mi_proyecto).
   Cada página define <body data-page="..."> y ui.js hidrata KPIs/tablas desde aquí. */
const DATA = {};

/* Dashboard admin y KPIs por módulo */
DATA.kpis = (slug) => {
  const rows = {
    dashboard: [
      ["Ingresos mes", "$1.24M", "+12%", "up"],
      ["Pedidos", "3.412", "+4%", "up"],
      ["Usuarios activos", "8.921", "+23%", "up"],
      ["SLA soporte", "97%", "-1%", "down"],
    ],
    erp: [["Facturas", "1.842"], ["Órdenes compra", "214"], ["Stock total", "9.204"]],
    bpm: [["Procesos", "37"], ["Instancias activas", "128"], ["Tareas por vencer", "14"]],
    bi: [["Reportes", "62"], ["Datasources", "18"], ["Dashboards publicados", "9"]],
    crm: [["Clientes", "6.214"], ["Oportunidades", "342"], ["Tickets abiertos", "27"]],
    pos: [["Ventas hoy", "$8.4K"], ["Recibos", "96"], ["Devoluciones", "3"]],
    wms: [["Almacenes", "4"], ["Movimientos", "1.293"], ["Bajo stock", "21"]],
    scm: [["Proveedores", "186"], ["Órdenes por categoría", "9"], ["Lead time", "4.2d"]],
    tms: [["Envíos", "312"], ["Rutas activas", "18"], ["Entregas puntuales", "94%"]],
    sgc: [["Auditorías", "12"], ["No conformidades", "7"], ["Acciones correctivas", "19"]],
    sgsst: [["Riesgos", "160"], ["Incidentes AÑO", "3"], ["Capacitaciones", "14"]],
    sgsi: [["Políticas", "28"], ["Accesos solicitados", "44"], ["Controles", "210"]],
    sga: [["Impactos", "31"], ["Registros de residuos", "73"], ["Cumplimiento", "96%"]],
    hrms: [["Empleados", "412"], ["Asistencias hoy", "389"], ["Nómina", "$310K"]],
    lms: [["Cursos", "48"], ["Inscripciones", "1.204"], ["Certificados", "612"]],
    cms: [["Publicaciones", "183"], ["Páginas", "41"], ["Assets", "512"]],
    ai: [["Consultas IA", "2.104"], ["Docs indexados", "1.480"], ["Recuperación exitosa", "91%"]],
  };
  return rows[slug] || [["Registros", "0"]];
};

DATA.tables = {
  equivalencias: {
    cols: ["Área (repo real)", "Equivalente estático", "Detalle"],
    items: [
      ["backend/app/", "docs/ + data.js + api.js", "API y módulos se documentan y se hidratan como datos"],
      ["frontend/src/app/*", "apps/public|admin|client|external", "38 páginas, 1:1 con routes (docs/paginas.md)"],
      ["frontend/src/components|views", "packages/ui/ + apps/<slug>/", "Chrome y widgets en packages; vistas por página"],
      ["frontend/src/styles/globals.css", "packages/ui/css/{tokens,base,components,theme}.css", "Tokens y componentes en CSS plano"],
      ["frontend/public/", "packages/assets/", "Espejo del árbol de assets"],
      ["packages/contracts", "docs/api.md", "Envelope {data}/{error} documentado"],
      ["packages/ui|ai", "packages/ui/ + docs/ia.md", "UI single-source; IA documentada + asistente demo"],
      ["scripts/, .github/, docs/", "scripts/, .github/, docs/", "Reflejo directo (validación sin build)"],
    ],
  },
  erp: {
    cols: ["SKU", "Producto", "Categoría", "Precio", "Stock"],
    items: [
      ["WID-001", "Widget Pro", "Hardware", "$149.00", "482"],
      ["WID-002", "Widget Lite", "Hardware", "$79.00", "1.204"],
      ["SVC-003", "Soporte anual", "Servicios", "$599.00", "—"],
      ["LIC-004", "Licencia corporativa", "Software", "$899.00", "—"],
    ],
  },
  pedidos: {
    cols: ["Pedido", "Fecha", "Estado", "Total"],
    items: [
      ["#10234", "2026-09-10", "Entregado", "$1.240,00"],
      ["#10235", "2026-09-11", "En tránsito", "$320,00"],
      ["#10236", "2026-09-12", "Pagando", "$89,00"],
    ],
  },
  facturas: { cols: ["Factura", "Emisión", "Estado", "Monto"], items: [["F-8841", "2026-09-01", "Pagada", "$1.240,00"]] },
  tickets: { cols: ["Ticket", "Asunto", "Prioridad", "Estado"], items: [["T-119", "Error facturación", "Alta", "Abierto"]] },
  cursos: { cols: ["Curso", "Progreso", "Certificado"], items: [["ISO 9001 Fundamentos", "72%", "Pendiente"]] },
  documentos: { cols: ["Documento", "Tipo", "Descarga"], items: [["Certificado calidad.pdf", "PDF", "Descargar"]] },
  proveedores: { cols: ["Proveedor", "Servicio", "Tarifa", "Estado"], items: [["Logística Norte S.A.", "Envíos", "$2,10/paquete", "Activo"]] },
  portal: { cols: ["Órdenes SCM", "Cliente", "Monto", "Estado"], items: [["SCM-77", "mi_proyecto", "$8.900", "Pendiente"]] },
  wms: { cols: ["Almacén", "Ubicación", "Ocupación"], items: [["Bodega Central", "Bogotá", "68%"]] },
};

DATA.grids = {
  catalogo: [
    { img: "../../../packages/assets/images/productos/widget-pro.svg", title: "Widget Pro", price: "$149.00", desc: "Hardware de alto rendimiento." },
    { img: "../../assets/images/productos/widget-lite.svg", title: "Widget Lite", price: "$79.00", desc: "Edición para equipos pequeños." },
    { img: "../../../packages/assets/images/productos/soporte.svg", title: "Soporte anual", price: "$599.00", desc: "Acuerdo de nivel de servicio." },
  ],
  blog: [
    { title: "Cómo la automatización reduce costos", date: "2026-09-01", excerpt: "ERP y BPM en una sola plataforma.", link: "post-1/" },
    { title: "Guía para implementar ISO 27001", date: "2026-08-20", excerpt: "SGSI paso a paso.", link: "post-2/" },
  ],
};

DATA.months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
DATA.series = { ingresos: [40, 55, 48, 72, 64, 88, 80, 96, 102, 118, 124, 138], pedidos: [22, 30, 28, 41, 38, 52, 49, 60, 66, 72, 78, 90] };