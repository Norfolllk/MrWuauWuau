// Rutas /api/staff (CommonJS). Requieren sesion de staff o admin.
"use strict";

const express = require("express");
const c = require("../controllers/staff.controller");
const { requiereSesion, requiereStaff, auditoria } = require("../middlewares");

const router = express.Router();
router.use(requiereSesion, requiereStaff, auditoria("staff"));

router.get("/pedidos-hoy", c.pedidosHoy);
router.post("/pedidos/:id/entregar", c.entregar);
router.get("/checklist", c.checklist);
router.put("/checklist/:id", c.marcarChecklist);
router.get("/incidencias", c.incidencias);
router.post("/incidencias", c.crearIncidencia);
router.get("/turno", c.turno);
router.post("/turno/cerrar", c.cerrarTurno);

module.exports = router;
