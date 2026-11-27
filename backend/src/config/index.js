// Configuracion central del backend (CommonJS).
"use strict";

const path = require("node:path");
const fs = require("node:fs");

(function cargarEntorno() {
  if (process.env.NODE_ENV === "test") return;
  try {
    const dotenv = require("dotenv");
    const backend = path.resolve(__dirname, "..", "..");
    const raiz = path.resolve(backend, "..");
    for (const archivo of [
      path.join(raiz, ".env.local"),
      path.join(backend, ".env.local"),
      path.join(raiz, ".env")
    ]) {
      if (fs.existsSync(archivo)) dotenv.config({ path: archivo, override: false, quiet: true });
    }
  } catch (e) {
    /* dotenv opcional */
  }
})();

function num(v, def) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function bool(v, def = false) {
  if (v === undefined || v === null || v === "") return def;
  return ["1", "true", "yes", "si", "sí"].includes(String(v).toLowerCase());
}

const RAIZ = path.resolve(__dirname, "..", "..", "..");

const config = {
  raiz: RAIZ,
  entorno: process.env.NODE_ENV || "development",
  esProduccion: (process.env.NODE_ENV || "development") === "production",
  puerto: num(process.env.PORT, 4000),
  logLevel: process.env.LOG_LEVEL || "info",
  corsOrigenes: String(process.env.CORS_ORIGINS || "http://localhost:4000,http://127.0.0.1:4000,http://localhost:4100,http://127.0.0.1:4100,http://localhost:3000,http://127.0.0.1:3000,http://localhost:8080,http://127.0.0.1:8080,http://localhost:5500,http://127.0.0.1:5500")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  jsonLimit: process.env.JSON_LIMIT || "6mb",
  trustProxy: num(process.env.TRUST_PROXY, 1),

  cookie: {
    nombre: process.env.COOKIE_NAME || "ww_session",
    secure: bool(process.env.COOKIE_SECURE, false),
    sameSite: process.env.COOKIE_SAMESITE || "lax",
    maxAgeMs: num(process.env.COOKIE_MAX_AGE_MS, 30 * 24 * 3600 * 1000)
  },

  portal: {
    email: process.env.PORTAL_DEMO_EMAIL || 'demo@mrwuauwuau.com',
    password: process.env.PORTAL_DEMO_PASSWORD || 'wuau123',
    cookie: process.env.PORTAL_COOKIE_NAME || 'ww_portal',
    ttlSeg: num(process.env.PORTAL_TTL_SEC, 2 * 60 * 60)
  },

  enlaces: {
    secreto: process.env.ENLACE_SECRET || process.env.JWT_SECRET || "dev-secret-mrwuau-0123456789abcdef",
    ttlDias: num(process.env.ENLACE_TTL_DIAS, 30)
  },

  crypto: {
    key: process.env.ENCRYPTION_KEY || ""
  },

  jwt: {
    secreto: process.env.JWT_SECRET || "dev-secret-mrwuau-0123456789abcdef",
    expira: process.env.JWT_EXPIRES_IN || "8h",
    refrescoExpira: process.env.JWT_REFRESH_EXPIRES_IN || "30d"
  },

  db: {
    url: process.env.DB_URL || "",
    host: process.env.DB_HOST || "localhost",
    port: num(process.env.DB_PORT, 5432),
    user: process.env.DB_USER || "golosinas",
    password: process.env.DB_PASSWORD || "golosinas_dev",
    ownerUser: process.env.DB_MIGRATE_USER || process.env.DB_USER || "golosinas",
    ownerPassword: process.env.DB_MIGRATE_PASSWORD || process.env.DB_PASSWORD || "golosinas_dev",
    name: process.env.DB_NAME || "golosinas",
    ssl: bool(process.env.DB_SSL, false),
    sslCa: process.env.DB_SSL_CA || "",
    sslServername: process.env.DB_SSL_SERVERNAME || process.env.DB_HOST || "localhost",
    memoria: bool(process.env.USE_MEMORY, true),
    timeout: num(process.env.DB_CONNECT_TIMEOUT_MS, 5000)
  },

  tls: {
    enabled: bool(process.env.TLS_ENABLED, false),
    cert: process.env.TLS_CERT || "",
    key: process.env.TLS_KEY || "",
    port: num(process.env.HTTPS_PORT, 4443)
  },

  auth: {
    demo: bool(process.env.DEMO_AUTH, true) && (process.env.NODE_ENV || "development") !== "production",
    adminUsuario: process.env.ADMIN_USERNAME || "admin",
    adminPassword: process.env.ADMIN_PASSWORD || "1234",
    adminNombre: process.env.ADMIN_NAME || "Administrador Mr. WuauWuau",
    staffNombre: process.env.STAFF_NOMBRE || "Staff Prueba",
    staffPin: process.env.STAFF_PIN || "7391",
    bcryptRounds: num(process.env.BCRYPT_ROUNDS, 10)
  },

  limites: {
    max: num(process.env.RATE_LIMIT_MAX, 300),
    ventanaMs: num(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    authMax: num(process.env.AUTH_RATE_LIMIT_MAX, 30),
    store: process.env.RATE_LIMIT_STORE || "memory"
  },

  tienda: {
    whatsapp: process.env.WHATSAPP_NUMBER || "593985363375",
    provider: process.env.PAYMENT_PROVIDER || "mock",
    publicUrl: process.env.PUBLIC_URL || "http://localhost:4000",
    banco: {
      nombre: process.env.BANK_NAME || "",
      tipo: process.env.BANK_ACCOUNT_TYPE || "",
      cuenta: process.env.BANK_ACCOUNT || "",
      titular: process.env.BANK_OWNER || "",
      id: process.env.BANK_ID || ""
    }
  },

  ia: {
    url: process.env.AI_SERVICE_URL || "",
    apiKey: process.env.AI_SERVICE_API_KEY || process.env.AI_API_KEY || "",
    timeout: num(process.env.AI_TIMEOUT_MS, 3000)
  },

  sri: {
    ruc: process.env.SRI_RUC || "",
    razonSocial: process.env.SRI_RAZON_SOCIAL || "Mr. WuauWuau",
    nombreComercial: process.env.SRI_NOMBRE_COMERCIAL || "Mr. WuauWuau",
    establecimiento: process.env.SRI_ESTABLECIMIENTO || "001",
    puntoEmision: process.env.SRI_PUNTO_EMISION || "001",
    ambiente: process.env.SRI_AMBIENTE || "1",
    iva: num(process.env.SRI_IVA, 15),
    dirMatriz: process.env.SRI_DIRECCION || "Quito, Ecuador",
    wsEnabled: bool(process.env.SRI_WS_ENABLED, false),
    apiUrl: process.env.SRI_API_URL || "",
    recepcionUrl: process.env.SRI_RECEPCION_URL || "",
    autorizacionUrl: process.env.SRI_AUTORIZACION_URL || "",
    firmadorUrl: process.env.SRI_FIRMADOR_URL || "",
    firmadorApiKey: process.env.SRI_FIRMADOR_API_KEY || "",
    certificadoPath: process.env.SRI_CERTIFICADO_P12_PATH || ""
  },

  datos: {
    dir: process.env.DATA_DIR || path.join(RAIZ, "backend", ".data")
  },

  adminToken: process.env.ADMIN_TOKEN || "",
  metricsToken: process.env.METRICS_TOKEN || ""
};

// Guardas de produccion: sin secreto fuerte no se arranca; sin ADMIN_TOKEN el
// panel de la tienda queda deshabilitado y sin ADMIN_PASSWORD se avisa.
if (config.esProduccion) {
  if (!process.env.JWT_SECRET || String(process.env.JWT_SECRET).length < 32) {
    throw new Error("JWT_SECRET es obligatorio en produccion y debe tener al menos 32 caracteres.");
  }
  if (!process.env.ADMIN_TOKEN) {
    // eslint-disable-next-line no-console
    console.warn("[config] ADMIN_TOKEN no definido: el panel de pedidos/POS quedara deshabilitado.");
  }
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === "1234" || String(process.env.ADMIN_PASSWORD).length < 8) {
    throw new Error("ADMIN_PASSWORD fuerte es obligatorio en produccion (minimo 8 caracteres, no 1234).");
  }
  if (!process.env.ENCRYPTION_KEY || String(process.env.ENCRYPTION_KEY).length < 32) {
    throw new Error("ENCRYPTION_KEY es obligatorio en produccion (32 bytes en base64/hex o passphrase >= 32).");
  }
}

module.exports = config;
