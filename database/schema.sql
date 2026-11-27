-- ============================================================
-- Mr. WuauWuau Golosinas - Esquema PostgreSQL
-- Objetivo: pedidos, catalogo, inventario, caja, contenido y auditoria.
-- Ejecutar con: npm run db:migrate
-- ============================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     TEXT PRIMARY KEY,
  aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Seguridad ----------
CREATE TABLE IF NOT EXISTS usuarios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        TEXT NOT NULL,
  usuario       TEXT UNIQUE,
  rol           TEXT NOT NULL CHECK (rol IN ('admin', 'staff', 'cliente')),
  password_hash TEXT,
  pin_hash      TEXT,
  activo        BOOLEAN NOT NULL DEFAULT true,
  bloqueado     BOOLEAN NOT NULL DEFAULT false,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  token      TEXT PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_en  TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         BIGSERIAL PRIMARY KEY,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  accion     TEXT NOT NULL,
  entidad    TEXT,
  entidad_id TEXT,
  detalle    JSONB,
  ip         TEXT,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Catalogo ----------
CREATE TABLE IF NOT EXISTS productos (
  id          TEXT PRIMARY KEY,
  tipo        TEXT NOT NULL DEFAULT 'individual',
  nombre      TEXT NOT NULL,
  descripcion TEXT,
  precio      NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
  imagen      TEXT,
  logo        TEXT,
  orden       INTEGER NOT NULL DEFAULT 0,
  activo      BOOLEAN NOT NULL DEFAULT true,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS niveles_picor (
  id     TEXT PRIMARY KEY,
  label  TEXT NOT NULL,
  precio NUMERIC(10, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS extras (
  id     TEXT PRIMARY KEY,
  label  TEXT NOT NULL,
  precio NUMERIC(10, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS zonas_entrega (
  id     TEXT PRIMARY KEY,
  label  TEXT NOT NULL,
  precio NUMERIC(10, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cupones (
  codigo     TEXT PRIMARY KEY,
  porcentaje INTEGER NOT NULL CHECK (porcentaje BETWEEN 1 AND 100),
  activo     BOOLEAN NOT NULL DEFAULT true,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Clientes ----------
CREATE TABLE IF NOT EXISTS clientes (
  telefono           TEXT PRIMARY KEY,
  nombre             TEXT NOT NULL,
  email              TEXT,
  cedula             TEXT,
  direccion_habitual TEXT,
  notas              TEXT,
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Pedidos ----------
CREATE TABLE IF NOT EXISTS pedidos (
  codigo         TEXT PRIMARY KEY,
  cliente_tel    TEXT REFERENCES clientes(telefono) ON DELETE SET NULL,
  cliente_nombre TEXT NOT NULL,
  direccion      TEXT,
  estado         TEXT NOT NULL DEFAULT 'nuevo',
  canal          TEXT NOT NULL DEFAULT 'web',
  tipo_entrega   TEXT NOT NULL DEFAULT 'recoger',
  zona           TEXT,
  subtotal       NUMERIC(10, 2) NOT NULL DEFAULT 0,
  envio          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  descuento      NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  cupon          TEXT REFERENCES cupones(codigo) ON DELETE SET NULL,
  pagado         BOOLEAN NOT NULL DEFAULT false,
  metodo_pago    TEXT,
  nota           TEXT,
  fecha          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_fecha ON pedidos (fecha DESC);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos (estado);

CREATE TABLE IF NOT EXISTS pedido_items (
  id              BIGSERIAL PRIMARY KEY,
  pedido_codigo   TEXT NOT NULL REFERENCES pedidos(codigo) ON DELETE CASCADE,
  producto_id     TEXT REFERENCES productos(id) ON DELETE SET NULL,
  nombre          TEXT NOT NULL,
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(10, 2) NOT NULL,
  picor           TEXT,
  extras          JSONB NOT NULL DEFAULT '[]'::jsonb,
  nota            TEXT,
  subtotal        NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS pedido_historial (
  id            BIGSERIAL PRIMARY KEY,
  pedido_codigo TEXT NOT NULL REFERENCES pedidos(codigo) ON DELETE CASCADE,
  estado        TEXT NOT NULL,
  cambiado_por  TEXT NOT NULL DEFAULT 'sistema',
  cambiado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pagos (
  id            BIGSERIAL PRIMARY KEY,
  pedido_codigo TEXT NOT NULL REFERENCES pedidos(codigo) ON DELETE CASCADE,
  provider      TEXT NOT NULL DEFAULT 'mock',
  estado        TEXT NOT NULL,
  monto         NUMERIC(10, 2) NOT NULL,
  referencia    TEXT,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS comprobantes (
  id            BIGSERIAL PRIMARY KEY,
  pedido_codigo TEXT NOT NULL REFERENCES pedidos(codigo) ON DELETE CASCADE,
  archivo       TEXT,
  referencia    TEXT,
  verificado    BOOLEAN NOT NULL DEFAULT false,
  subido_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS calificaciones (
  pedido_codigo TEXT PRIMARY KEY REFERENCES pedidos(codigo) ON DELETE CASCADE,
  estrellas     INTEGER NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  comentario    TEXT,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Caja ----------
CREATE TABLE IF NOT EXISTS movimientos_caja (
  id            BIGSERIAL PRIMARY KEY,
  tipo          TEXT NOT NULL CHECK (tipo IN ('ingreso', 'gasto')),
  concepto      TEXT NOT NULL,
  monto         NUMERIC(10, 2) NOT NULL,
  pedido_codigo TEXT REFERENCES pedidos(codigo) ON DELETE SET NULL,
  metodo        TEXT NOT NULL DEFAULT 'efectivo',
  creado_por    TEXT NOT NULL DEFAULT 'sistema',
  fecha         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Inventario ----------
CREATE TABLE IF NOT EXISTS inventario (
  id           TEXT PRIMARY KEY,
  nombre       TEXT NOT NULL,
  unidad       TEXT NOT NULL DEFAULT 'unidad',
  stock_actual NUMERIC(10, 2) NOT NULL DEFAULT 0,
  stock_minimo NUMERIC(10, 2) NOT NULL DEFAULT 0,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS movimientos_inventario (
  id            BIGSERIAL PRIMARY KEY,
  inventario_id TEXT NOT NULL REFERENCES inventario(id) ON DELETE CASCADE,
  delta         NUMERIC(10, 2) NOT NULL,
  motivo        TEXT,
  creado_por    TEXT NOT NULL DEFAULT 'sistema',
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS checklist (
  id             TEXT PRIMARY KEY,
  fecha          DATE NOT NULL DEFAULT CURRENT_DATE,
  nombre         TEXT NOT NULL,
  cantidad_texto TEXT,
  listo          BOOLEAN NOT NULL DEFAULT false
);

-- ---------- Compras ----------
CREATE TABLE IF NOT EXISTS proveedores (
  id       TEXT PRIMARY KEY,
  nombre   TEXT NOT NULL,
  contacto TEXT,
  provee   TEXT,
  activo   BOOLEAN NOT NULL DEFAULT true
);

-- ---------- Operacion ----------
CREATE TABLE IF NOT EXISTS agenda (
  id          TEXT PRIMARY KEY,
  lugar       TEXT NOT NULL,
  fecha       DATE NOT NULL,
  hora_ini    TEXT,
  hora_fin    TEXT,
  descripcion TEXT
);

CREATE TABLE IF NOT EXISTS incidencias (
  id            TEXT PRIMARY KEY,
  descripcion   TEXT NOT NULL,
  estado        TEXT NOT NULL DEFAULT 'abierta',
  pedido_codigo TEXT REFERENCES pedidos(codigo) ON DELETE SET NULL,
  reportado_por TEXT,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
  resuelto_en   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS turnos (
  usuario_id    UUID PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  abierto       BOOLEAN NOT NULL DEFAULT false,
  abierto_en    TIMESTAMPTZ,
  cerrado_en    TIMESTAMPTZ,
  efectivo_cobrado NUMERIC(10, 2)
);

CREATE TABLE IF NOT EXISTS postulaciones (
  id         TEXT PRIMARY KEY,
  nombre     TEXT NOT NULL,
  telefono   TEXT NOT NULL,
  puesto     TEXT,
  mensaje    TEXT,
  estado     TEXT NOT NULL DEFAULT 'nueva',
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS testimonios (
  id        TEXT PRIMARY KEY,
  nombre    TEXT NOT NULL,
  texto     TEXT NOT NULL,
  estrellas INTEGER NOT NULL DEFAULT 5,
  publicado BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS faqs (
  id        TEXT PRIMARY KEY,
  pregunta  TEXT NOT NULL,
  respuesta TEXT NOT NULL,
  orden     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS configuracion (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL
);

-- Estado completo de la aplicacion (compatibilidad con la capa sincrona).
CREATE TABLE IF NOT EXISTS app_state (
  id          TEXT PRIMARY KEY,
  datos       JSONB NOT NULL,
  actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Facturacion electronica (SRI).
CREATE TABLE IF NOT EXISTS facturas (
  clave_acceso      TEXT PRIMARY KEY,
  pedido_id         TEXT REFERENCES pedidos(codigo) ON DELETE SET NULL,
  estado            TEXT NOT NULL DEFAULT 'pendiente',
  ambiente          TEXT,
  ruc               TEXT,
  razon_social      TEXT,
  secuencial        TEXT,
  xml               TEXT,
  autorizacion      TEXT,
  numero_autorizacion TEXT,
  error             TEXT,
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_facturas_pedido ON facturas (pedido_id);
CREATE INDEX IF NOT EXISTS idx_facturas_estado ON facturas (estado);
