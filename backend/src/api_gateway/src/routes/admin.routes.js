// Rutas /api/admin (CommonJS). Requieren sesion de administrador.
"use strict";

const express = require("express");
const c = require("../controllers/admin.controller");
const { requiereSesion, requiereRol, auditoria, limitePeticiones } = require("../middlewares");
const config = require("../../../config");

const router = express.Router();
router.use(limitePeticiones({ max: config.limites.max }));
router.use(requiereSesion, requiereRol("admin"), auditoria("admin"));

router.get("/resumen", c.resumen);
router.get("/pedidos", c.pedidos);
router.post("/pedidos", c.crearPedido);
router.get("/pedidos/:id", c.pedido);
router.post("/pedidos/:id/estado", c.estadoPedido);
router.post("/pedidos/:id/cancelar", c.cancelarPedido);
router.post("/pedidos/:id/pago", c.pagoPedido);

router.get("/agenda", c.agenda);
router.post("/agenda", c.crearAgenda);
router.delete("/agenda/:id", c.eliminarAgenda);

router.get("/incidencias", c.incidencias);
router.post("/incidencias/:id/resolver", c.resolverIncidencia);

router.get("/productos", c.productos);
router.post("/productos", c.crearProducto);
router.patch("/productos/:id", c.actualizarProducto);

router.get("/cupones", c.cupones);
router.post("/cupones", c.crearCupon);
router.patch("/cupones/:codigo", c.actualizarCupon);

router.get("/clientes", c.clientes);
router.get("/clientes/:telefono", c.cliente);
router.patch("/clientes/:telefono", c.actualizarCliente);

router.get("/calificaciones", c.calificaciones);

router.get("/inventario", c.inventario);
router.post("/inventario", c.crearInventario);
router.patch("/inventario/:id", c.actualizarInventario);
router.post("/inventario/:id/ajuste", c.ajusteInventario);
router.get("/checklist", c.checklist);
router.put("/checklist", c.guardarChecklist);

router.get("/proveedores", c.proveedores);
router.post("/proveedores", c.crearProveedor);
router.patch("/proveedores/:id", c.actualizarProveedor);
router.delete("/proveedores/:id", c.eliminarProveedor);

router.get("/caja", c.caja);
router.post("/caja/gastos", c.crearGasto);
router.get("/reportes", c.reportes);

router.get("/testimonios", c.testimonios);
router.post("/testimonios", c.crearTestimonio);
router.patch("/testimonios/:id", c.actualizarTestimonio);
router.delete("/testimonios/:id", c.eliminarTestimonio);

router.get("/faqs", c.faqs);
router.post("/faqs", c.crearFaq);
router.patch("/faqs/:id", c.actualizarFaq);
router.delete("/faqs/:id", c.eliminarFaq);

router.get("/postulaciones", c.postulaciones);
router.post("/postulaciones/:id/estado", c.actualizarPostulacion);

router.get("/usuarios", c.usuarios);
router.post("/usuarios", c.crearUsuario);
router.patch("/usuarios/:id", c.actualizarUsuario);
router.post("/usuarios/:id/revocar", c.revocarUsuario);

router.get("/turnos", c.turnos);
router.post("/turnos/:id/reabrir", c.reabrirTurno);

router.get("/actividad", c.actividad);
router.get("/config", c.config);
router.put("/config", c.guardarConfig);
router.get("/integraciones", c.integraciones);

module.exports = router;
