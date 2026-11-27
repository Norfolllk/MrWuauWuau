#!/usr/bin/env node
// Prueba de carga simple de la tienda (CommonJS, sin dependencias).
// Levanta el backend en un puerto efimero con datos temporales y crea N pedidos
// concurrentes. Uso:
//   node test/load/estres-pedidos.js            (50 pedidos, 10 en paralelo)
//   PEDIDOS=200 CONCURRENCIA=25 node test/load/estres-pedidos.js
"use strict";

const { spawn } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const RAIZ = path.resolve(__dirname, "..", "..");
const TOTAL = Math.max(1, Number(process.env.PEDIDOS) || 50);
const CONCURRENCIA = Math.max(1, Number(process.env.CONCURRENCIA) || 10);
const DIR = mkdtempSync(path.join(os.tmpdir(), "ww-load-"));
const PUERTO = 5200 + Math.floor(Math.random() * 300);
const BASE = "http://127.0.0.1:" + PUERTO;

const hijo = spawn(process.execPath, [path.join(RAIZ, "backend", "src", "server.js")], {
  cwd: RAIZ,
  env: {
    ...process.env,
    PORT: String(PUERTO),
    USE_MEMORY: "true",
    DATA_DIR: DIR,
    LOG_LEVEL: "error",
    NODE_ENV: "test"
  },
  stdio: "ignore"
});

function pedido(i) {
  const metodos = ["whatsapp", "tarjeta", "transferencia"];
  return {
    items: [{ id: i % 2 === 0 ? "combo-fruti" : "combo-gomi", qty: 1, picor: "medio" }],
    cliente: { nombre: "Carga " + i, telefono: "099" + String(1000000 + i).slice(-7) },
    entrega: { tipo: "retiro" },
    pago: { metodo: metodos[i % metodos.length] }
  };
}

async function esperarServidor() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(BASE + "/api/v1/health");
      if (r.ok) return true;
    } catch (e) {
      /* aun no */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function crear(i) {
  const inicio = process.hrtime.bigint();
  const res = await fetch(BASE + "/api/v1/tienda/pedidos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pedido(i))
  });
  const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
  return { status: res.status, ms };
}

async function main() {
  if (!(await esperarServidor())) throw new Error("El servidor no arranco en " + BASE);

  const resultados = [];
  let siguiente = 0;
  const inicio = Date.now();

  async function trabajador() {
    while (siguiente < TOTAL) {
      const i = siguiente++;
      try {
        resultados.push(await crear(i));
      } catch (e) {
        resultados.push({ status: 0, ms: 0 });
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));
  const duracion = (Date.now() - inicio) / 1000;
  const ok = resultados.filter((r) => r.status === 201).length;
  const errores = resultados.length - ok;
  const tiempos = resultados.map((r) => r.ms).sort((a, b) => a - b);
  const p95 = tiempos.length ? tiempos[Math.floor(tiempos.length * 0.95) - 1] || tiempos[tiempos.length - 1] : 0;
  const promedio = tiempos.length ? tiempos.reduce((s, t) => s + t, 0) / tiempos.length : 0;

  console.log("Pedidos:      " + TOTAL + " (concurrencia " + CONCURRENCIA + ")");
  console.log("OK 201:       " + ok);
  console.log("Errores:      " + errores);
  console.log("Duracion:     " + duracion.toFixed(2) + " s");
  console.log("RPS:          " + (TOTAL / duracion).toFixed(1));
  console.log("Latencia avg: " + promedio.toFixed(1) + " ms");
  console.log("Latencia p95: " + p95.toFixed(1) + " ms");

  process.exitCode = errores === 0 ? 0 : 1;
}

main()
  .catch((e) => {
    console.error("Error en la prueba de carga:", e.message);
    process.exitCode = 1;
  })
  .finally(() => {
    hijo.kill();
    try {
      rmSync(DIR, { recursive: true, force: true });
    } catch (e) {
      /* noop */
    }
  });
