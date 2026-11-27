// Pruebas del helper RLS (sin base real).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const { conRol } = require("../src/db/rls");

function poolFalso(registro) {
  return {
    connect: async () => ({
      query: async (sql, params) => {
        registro.push({ sql, params });
        if (sql === "ROLLBACK") throw new Error("rollback forzado");
        return { rows: [], rowCount: 0 };
      },
      release: () => registro.push({ sql: "RELEASE" })
    })
  };
}

test("conRol abre transaccion y fija rol/usuario", async () => {
  const registro = [];
  const r = await conRol("staff", "u-123", async () => "ok", poolFalso(registro));
  assert.equal(r, "ok");
  assert.match(registro[0].sql, /BEGIN/);
  assert.deepEqual(registro[1].params, ["staff"]);
  assert.deepEqual(registro[2].params, ["u-123"]);
  assert.match(registro[3].sql, /COMMIT/);
  assert.match(registro.find((x) => x.sql === "RELEASE").sql, /RELEASE/);
});

test("conRol hace rollback si la funcion falla", async () => {
  const registro = [];
  await assert.rejects(() => conRol("admin", "u-1", async () => { throw new Error("boom"); }, poolFalso(registro)), /boom/);
  assert.ok(registro.some((x) => /ROLLBACK/.test(x.sql)));
  assert.ok(registro.some((x) => x.sql === "RELEASE"));
});
