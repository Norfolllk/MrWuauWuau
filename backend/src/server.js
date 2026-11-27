// Arranque del servidor (CommonJS).
"use strict";

const path = require("node:path");
const fs = require("node:fs");
const https = require("node:https");

// Carga .env sin depender de la carpeta desde la que se ejecute.
(function cargarEnv() {
  if (process.env.NODE_ENV === "test") return;
  try {
    const base = path.resolve(__dirname, "..");
    const root = path.resolve(base, "..");
    require("dotenv").config({ path: path.join(root, ".env.local"), quiet: true });
    require("dotenv").config({ path: path.join(base, ".env.local"), quiet: true });
    require("dotenv").config({ path: path.join(root, ".env"), quiet: true });
  } catch (e) {
    /* dotenv opcional */
  }
})();

const config = require("./config");
const logger = require("./utils/logger");
const store = require("./db/store");
const { cerrar: cerrarPool } = require("./db/pool");
const app = require("./app");

// HOST por defecto 0.0.0.0: acepta 127.0.0.1, localhost y otros equipos de la red.
const HOST = process.env.HOST || "0.0.0.0";

async function main() {
  const persistencia = await store.inicializar();
  logger.info("Persistencia: " + persistencia.modo + (persistencia.ultimoError ? " (" + persistencia.ultimoError + ")" : ""));

  let servidor;
  let protocolo = "http";
  let puerto = config.puerto;
  if (config.tls.enabled) {
    if (!config.tls.cert || !config.tls.key) {
      throw new Error("TLS_ENABLED=true requiere TLS_CERT y TLS_KEY.");
    }
    protocolo = "https";
    puerto = config.tls.port;
    servidor = https.createServer({
      cert: fs.readFileSync(path.resolve(config.raiz, config.tls.cert)),
      key: fs.readFileSync(path.resolve(config.raiz, config.tls.key))
    }, app).listen(puerto, HOST, () => {
      logger.info(`Mr. WuauWuau API en https://localhost:${puerto} (escucha en ${HOST})`);
      logger.info(`Sitio:    https://localhost:${puerto}/site/`);
      logger.info(`Tienda:   https://localhost:${puerto}/tienda/`);
      logger.info(`Portales: https://localhost:${puerto}/portales/`);
      logger.info(`Panel:    https://localhost:${puerto}/panel/`);
      logger.info(`Persistencia activa: ${persistencia.persistencia}`);
    });
  } else {
    servidor = app.listen(puerto, HOST, () => {
      logger.info(`Mr. WuauWuau API en http://localhost:${puerto} (escucha en ${HOST})`);
      logger.info(`Sitio:    http://localhost:${puerto}/site/`);
      logger.info(`Tienda:   http://localhost:${puerto}/tienda/`);
      logger.info(`Portales: http://localhost:${puerto}/portales/`);
      logger.info(`Panel:    http://localhost:${puerto}/panel/`);
      logger.info(`Persistencia activa: ${persistencia.persistencia}`);
    });
  }
  servidor.protocolo = protocolo;

  async function cerrar(senal) {
    logger.info("Cerrando por " + senal);
    const timeout = setTimeout(() => process.exit(1), 8000);
    if (timeout.unref) timeout.unref();
    servidor.close(async () => {
      try {
        await store.flush();
        await cerrarPool();
      } catch (e) {
        logger.error("Error al cerrar", e.message);
      }
      process.exit(0);
    });
  }

  process.on("SIGINT", () => cerrar("SIGINT"));
  process.on("SIGTERM", () => cerrar("SIGTERM"));

  return servidor;
}

if (require.main === module) {
  main().catch((e) => {
    logger.error("No se pudo arrancar el servidor", e.message);
    process.exit(1);
  });
}

module.exports = { main };
