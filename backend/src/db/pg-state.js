// Persistencia del estado por ámbitos en PostgreSQL (tabla app_state_scopes).
// RLS protege por fila (scope + owner_id); el contenido sigue cifrado por la app.
"use strict";

const { consultar } = require("./pool");

const SQL_CARGAR = "SELECT datos FROM app_state_scopes WHERE scope = $1 AND owner_id = $2";
const SQL_GUARDAR =
  "INSERT INTO app_state_scopes (scope, owner_id, datos, actualizado) VALUES ($1, $2, $3::jsonb, now()) " +
  "ON CONFLICT (scope, owner_id) DO UPDATE SET datos = EXCLUDED.datos, actualizado = now()";

// Crea un adaptador a partir de una funcion de consulta (inyectable en tests).
function crearAdaptador(consultarFn) {
  return {
    async cargar(scope = "global", ownerId = "") {
      const r = await consultarFn(SQL_CARGAR, [scope, ownerId]);
      return r && r.rowCount ? r.rows[0].datos : null;
    },
    async guardar(datos, scope = "global", ownerId = "") {
      await consultarFn(SQL_GUARDAR, [scope, ownerId, JSON.stringify(datos)]);
      return true;
    }
  };
}

const adaptador = crearAdaptador(consultar);

module.exports = {
  ...adaptador,
  crearAdaptador,
  SQL_CARGAR,
  SQL_GUARDAR
};
