// Rutas /api/v1/ia (CommonJS).
"use strict";

const express = require("express");
const c = require("../../controllers/ia.controller");
const { requiereAdminToken } = require("../../middlewares");

const router = express.Router();

router.get("/estado", c.estado);
router.post("/recomendacion", c.recomendacion);
router.post("/procesamiento", c.procesamiento);
router.post("/prediccion", requiereAdminToken, c.prediccion);

module.exports = router;
