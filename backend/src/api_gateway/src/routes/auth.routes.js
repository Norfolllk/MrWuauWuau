// Rutas /api/auth (CommonJS). Respuestas planas.
"use strict";

const express = require("express");
const c = require("../controllers/auth.controller");
const { limitePeticiones, requiereSesion } = require("../middlewares");
const config = require("../../../config");

const router = express.Router();
const limiteAuth = limitePeticiones({ max: config.limites.authMax, ventanaMs: config.limites.ventanaMs });

router.post("/admin", limiteAuth, c.admin);
router.post("/staff", limiteAuth, c.staff);
router.post("/refrescar", limiteAuth, c.refrescar);
router.post("/salir", limiteAuth, c.salir);
router.get("/yo", requiereSesion, c.yo);

module.exports = router;
