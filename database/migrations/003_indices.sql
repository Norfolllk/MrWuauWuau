-- 003 - Indices de operacion
CREATE INDEX IF NOT EXISTS idx_caja_fecha ON movimientos_caja (fecha DESC);
CREATE INDEX IF NOT EXISTS idx_incidencias_estado ON incidencias (estado);
CREATE INDEX IF NOT EXISTS idx_postulaciones_estado ON postulaciones (estado);
