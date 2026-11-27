-- 007 - app_state por ámbitos y sesiones de portal.
-- RLS se aplica por fila: scope + owner_id. El contenido sigue cifrado por la app.

CREATE TABLE IF NOT EXISTS app_state_scopes (
  scope       TEXT NOT NULL,
  owner_id    TEXT NOT NULL DEFAULT '',
  datos       JSONB NOT NULL,
  actualizado TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, owner_id)
);

INSERT INTO app_state_scopes (scope, owner_id, datos)
SELECT 'global', '', datos FROM app_state WHERE id = 'default'
ON CONFLICT (scope, owner_id) DO NOTHING;

ALTER TABLE app_state_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_state_scopes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS app_state_scopes_admin ON app_state_scopes;
CREATE POLICY app_state_scopes_admin ON app_state_scopes
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');

DROP POLICY IF EXISTS app_state_scopes_read ON app_state_scopes;
CREATE POLICY app_state_scopes_read ON app_state_scopes
  FOR SELECT
  USING (
    scope = 'global'
    OR scope = 'portal:' || current_setting('app.rol', true)
    OR (owner_id <> '' AND owner_id = current_setting('app.usuario_id', true))
  );

DROP POLICY IF EXISTS app_state_scopes_write ON app_state_scopes;
CREATE POLICY app_state_scopes_write ON app_state_scopes
  FOR ALL
  USING (
    scope = 'global'
    OR scope = 'portal:' || current_setting('app.rol', true)
    OR (owner_id <> '' AND owner_id = current_setting('app.usuario_id', true))
  )
  WITH CHECK (
    scope = 'global'
    OR scope = 'portal:' || current_setting('app.rol', true)
    OR (owner_id <> '' AND owner_id = current_setting('app.usuario_id', true))
  );

CREATE TABLE IF NOT EXISTS portal_sesiones (
  jti        UUID PRIMARY KEY,
  rol        TEXT NOT NULL,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_en  TIMESTAMPTZ NOT NULL
);

ALTER TABLE portal_sesiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_sesiones FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS portal_sesiones_admin ON portal_sesiones;
CREATE POLICY portal_sesiones_admin ON portal_sesiones
  USING (current_setting('app.rol', true) = 'admin')
  WITH CHECK (current_setting('app.rol', true) = 'admin');
