// Indice de rutas /api/v1 (CommonJS).
"use strict";

const express = require("express");
const health = require("./health.routes");
const tienda = require("./tienda.routes");
const facturacion = require("./facturacion.routes");
const ia = require("./ia.routes");

const router = express.Router();

router.use("/health", health);
router.use("/tienda", tienda);
router.use("/facturacion", facturacion);
router.use("/ia", ia);

module.exports = router;
