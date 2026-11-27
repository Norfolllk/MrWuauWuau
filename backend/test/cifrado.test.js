// Pruebas de cifrado en reposo (AES-256-GCM).
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ww-cifrado-"));
process.env.DATA_DIR = DIR;
process.env.USE_MEMORY = "true";
process.env.ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef";
process.env.JWT_SECRET = "test-secret-0123456789abcdef0123456789";

const cifrado = require("../src/security/cifrado");

test.after(() => {
  try {
    fs.rmSync(DIR, { recursive: true, force: true });
  } catch (e) {
    /* noop */
  }
});

test("cifra y descifra el estado", () => {
  const original = { pedidos: [{ id: "WW-1", cliente: { email: "ana@example.com" } }], total: 3.5 };
  const paquete = cifrado.cifrarEstado(original);
  assert.equal(paquete.__cifrado, "aes-256-gcm");
  assert.notEqual(paquete.data, JSON.stringify(original));
  assert.deepEqual(cifrado.descifrarEstado(paquete), original);
});

test("detecta manipulacion del contenido cifrado", () => {
  const paquete = cifrado.cifrarEstado({ a: 1 });
  const alterado = { ...paquete, data: Buffer.from('{"a":2}').toString("base64") };
  assert.throws(() => cifrado.descifrarEstado(alterado));
});

test("el store guarda el archivo cifrado y lo descifra al cargar", () => {
  const store = require("../src/db/store");
  store._reiniciar();
  const datos = store.cargar();
  assert.equal(datos.productos.length, 11);
  store.guardar();

  const crudo = JSON.parse(fs.readFileSync(store.ARCHIVO, "utf8"));
  assert.equal(crudo.__cifrado, "aes-256-gcm");

  store._reiniciar();
  assert.equal(store.cargar().productos.length, 11);
});
