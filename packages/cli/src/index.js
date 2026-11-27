#!/usr/bin/env node
// @mrwuau/cli - utilidades de linea de comandos (ESM).
import { crearCliente } from "../../sdk-js/src/index.js";

const [, , comando, arg] = process.argv;
const base = process.env.WW_BASE_URL || "http://127.0.0.1:4000";
const api = crearCliente({ base });

const comandos = {
  async health() {
    console.log(JSON.stringify(await api.health(), null, 2));
  },
  async menu() {
    const m = await api.menu();
    console.log(`${m.products.length} productos`);
    m.products.forEach((p) => console.log(`  ${p.id.padEnd(20)} ${p.precio}`));
  },
  async seguimiento() {
    if (!arg) return console.error("Uso: node packages/cli/src/index.js seguimiento WW-1027");
    console.log(JSON.stringify(await api.seguimiento(arg), null, 2));
  },
  async portal() {
    console.log(JSON.stringify(await api.portal(arg || "titular"), null, 2));
  },
  help() {
    console.log("Comandos: health | menu | seguimiento <codigo> | portal <rol>");
  }
};

(comandos[comando] || comandos.help)();
