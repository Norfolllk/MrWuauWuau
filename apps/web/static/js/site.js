/* SITE CONFIG — equivalente de frontend/src/config/{site,modules,navigation}.ts (mi_proyecto) */
const SITE = {
  name: "mi_proyecto",
  url: "/",
  lang: "es",
  description: "Plataforma empresarial multi-módulo",
  personas: ["public", "admin", "client", "external"],
};

const PERSONAS = {
  public: {
    nav: [
      ["/", "Inicio"],
      ["/catalogo/", "Catálogo"],
      ["/sobre-nosotros/", "Sobre nosotros"],
      ["/contactenos/", "Contáctenos"],
      ["/blog/", "Blog"],
    ],
    extra: [
      ["/login/", "Acceso"],
      ["/registro/", "Registro"],
    ],
  },
  admin: { nav: [["/", "Dashboard"]] },
  client: { nav: [["/", "Mi portal"]] },
  external: { nav: [["/", "Mi portal"]] },
};

/* 16 módulos (mirror de docs/modulos.md y backend/app/modules/registry.py) */
const MODULES = [
  { slug: "erp", name: "ERP", desc: "Finanzas, compras y producción" },
  { slug: "bpm", name: "BPM", desc: "Procesos y flujos de trabajo" },
  { slug: "bi", name: "BI", desc: "Reportes y dashboards" },
  { slug: "crm", name: "CRM", desc: "Clientes, ventas y soporte" },
  { slug: "pos", name: "POS", desc: "Punto de venta" },
  { slug: "wms", name: "WMS", desc: "Almacén e inventario" },
  { slug: "scm", name: "SCM", desc: "Cadena de suministro" },
  { slug: "tms", name: "TMS", desc: "Transporte y rutas" },
  { slug: "sgc", name: "SGC", desc: "Calidad ISO 9001" },
  { slug: "sgsst", name: "SG-SST", desc: "Seguridad y salud en el trabajo" },
  { slug: "sgsi", name: "SGSI", desc: "Seguridad de la información ISO 27001" },
  { slug: "sga", name: "SGA", desc: "Gestión ambiental ISO 14001" },
  { slug: "hrms", name: "HRMS", desc: "Talento humano" },
  { slug: "lms", name: "LMS", desc: "Capacitación y aprendizaje" },
  { slug: "cms", name: "CMS", desc: "Contenidos y página web" },
  { slug: "ai", name: "IA", desc: "LLM, RAG y asistente" },
];

/* Persona cliente — secciones del portal (mirror de (client)) */
const CLIENT_NAV = [
  ["/", "Dashboard", "dashboard"],
  ["/pedidos/", "Pedidos", "pedidos"],
  ["/facturas/", "Facturas", "facturas"],
  ["/tickets/", "Tickets", "tickets"],
  ["/cursos/", "Cursos", "cursos"],
  ["/documentos/", "Documentos", "documentos"],
  ["/asistente/", "Asistente IA", "asistente"],
];

/* Persona externo — portal proveedores */
const EXTERNAL_NAV = [
  ["/", "Dashboard", "dashboard"],
  ["/proveedores/", "Perfil proveedor", "proveedores"],
  ["/portal/", "Compras SCM", "portal"],
];

const appOf = { public: "public", admin: "admin", client: "client", external: "external" };