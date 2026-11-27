// Rutas de salud (CommonJS).
"use strict";

const express = require("express");
const config = require("../../../../config");
const store = require("../../../../db/store");

const router = express.Router();

router.get("/", (req, res) => {
  const d = store.cargar();
  res.json({
    status: "ok",
    servicio: "mrwuau-golosinas",
    version: "1.0.0",
    entorno: config.entorno,
    persistencia: config.db.memoria ? "json" : "postgres",
    pedidos: d.pedidos.length,
    productos: d.productos.length,
    uptime_s: Math.round(process.uptime()),
    hora: new Date().toISOString()
  });
});

module.exports = router;
