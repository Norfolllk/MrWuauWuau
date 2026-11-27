-- 006 - RLS efectiva: el rol de aplicación no es dueño y las tablas fuerzan RLS.
-- Las migraciones/seed usan golosinas_owner; el runtime usa golosinas_app.

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios FORCE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens FORCE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes FORCE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos FORCE ROW LEVEL SECURITY;
ALTER TABLE pagos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos FORCE ROW LEVEL SECURITY;
ALTER TABLE comprobantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comprobantes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS usuarios_admin ON usuarios;
CREATE POLICY usuarios_admin ON usuarios
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');

DROP POLICY IF EXISTS refresh_tokens_admin ON refresh_tokens;
CREATE POLICY refresh_tokens_admin ON refresh_tokens
  USING (current_setting('app.rol', true) = 'admin'
    OR usuario_id::text = current_setting('app.usuario_id', true))
  WITH CHECK (current_setting('app.rol', true) = 'admin'
    OR usuario_id::text = current_setting('app.usuario_id', true));

DROP POLICY IF EXISTS clientes_staff ON clientes;
CREATE POLICY clientes_staff ON clientes
  USING (current_setting('app.rol', true) IN ('admin', 'staff'))
  WITH CHECK (current_setting('app.rol', true) IN ('admin', 'staff'));

DROP POLICY IF EXISTS pedidos_admin ON pedidos;
CREATE POLICY pedidos_admin ON pedidos
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');

DROP POLICY IF EXISTS pedidos_staff ON pedidos;
CREATE POLICY pedidos_staff ON pedidos
  FOR SELECT
  USING (current_setting('app.rol', true) = 'staff' AND fecha::date = CURRENT_DATE);

DROP POLICY IF EXISTS pagos_admin ON pagos;
CREATE POLICY pagos_admin ON pagos
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');

DROP POLICY IF EXISTS comprobantes_admin ON comprobantes;
CREATE POLICY comprobantes_admin ON comprobantes
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');

ALTER TABLE app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_state FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS app_state_admin ON app_state;
CREATE POLICY app_state_admin ON app_state
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');
