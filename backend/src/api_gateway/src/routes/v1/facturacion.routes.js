// Rutas /api/v1/facturacion (CommonJS). Requieren token de administrador.
"use strict";

const express = require("express");
const c = require("../../controllers/facturacion.controller");
const { requiereAdminToken } = require("../../middlewares");

const router = express.Router();
router.use(requiereAdminToken);

router.get("/estado", c.estado);
router.get("/facturas", c.listar);
router.get("/facturas/:clave", c.obtener);
router.get("/facturas/:clave/ride", c.ride);
router.post("/pedidos/:codigo", c.emitir);
router.post("/cola/procesar", c.procesar);
router.post("/facturas/:clave/anular", c.anular);

module.exports = router;
