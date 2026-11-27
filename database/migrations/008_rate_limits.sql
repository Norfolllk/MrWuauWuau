-- 008 - Rate limit y bloqueos compartidos entre instancias.

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket     TEXT PRIMARY KEY,
  contador   INTEGER NOT NULL DEFAULT 0,
  ventana    BIGINT NOT NULL,
  expira_en  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_expira ON rate_limits (expira_en);

CREATE TABLE IF NOT EXISTS auth_intentos (
  bucket          TEXT PRIMARY KEY,
  fallos          INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta TIMESTAMPTZ,
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_intentos_bloqueo ON auth_intentos (bloqueado_hasta);
