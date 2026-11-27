-- 004 - Estado de la aplicacion y facturacion electronica

CREATE TABLE IF NOT EXISTS app_state (
  id          TEXT PRIMARY KEY,
  datos       JSONB NOT NULL,
  actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
