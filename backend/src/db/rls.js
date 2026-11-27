// Helper de Row-Level Security: fija app.rol/app.usuario_id dentro de una transaccion.
// Uso: conRol('staff', usuario.id, async (client) => client.query(...))
"use strict";

const { obtener } = require("./pool");

async function conRol(rol, usuarioId, fn, pool = null) {
  const conexion = pool || obtener();
  if (!conexion) return fn(null);
  const client = await conexion.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.rol', $1, true)", [String(rol || "")]);
    if (usuarioId) await client.query("SELECT set_config('app.usuario_id', $1, true)", [String(usuarioId)]);
    const resultado = await fn(client);
    await client.query("COMMIT");
    return resultado;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      /* noop */
    }
    throw e;
  } finally {
    client.release();
  }
}

module.exports = { conRol };
