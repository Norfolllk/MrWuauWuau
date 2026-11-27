// Rutas /api/public del sitio (CommonJS). Respuestas planas.
"use strict";

const express = require("express");
const c = require("../controllers/public.controller");
const portal = require("../controllers/portal.controller");
const { botGuard, requierePortal, requierePortalRol } = require("../middlewares");

const router = express.Router();

router.get("/config", c.config);
router.get("/stand-hoy", c.standHoy);
router.get("/catalogo", c.catalogo);
router.get("/faqs", c.faqs);
router.get("/testimonios", c.testimonios);
router.post("/pedidos", botGuard, c.crearPedido);
router.get("/seguimiento/:codigo", c.seguimiento);
router.post("/seguimiento/:codigo/calificacion", c.calificar);
router.post("/cupones/validar", c.validarCupon);
router.post("/postulaciones", botGuard, c.postulacion);

// Portales por rol (solo lectura)
router.get("/portal/:rol", requierePortal, requierePortalRol, portal.resumen);
router.get("/portal/:rol/:modulo", requierePortal, requierePortalRol, portal.modulo);

module.exports = router;
