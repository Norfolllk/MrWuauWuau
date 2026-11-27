// Rutas /api/v1/tienda (CommonJS). Envelope { data }.
"use strict";

const express = require("express");
const c = require("../../controllers/tienda.controller");
const { requiereAdminToken, botGuard } = require("../../middlewares");

const router = express.Router();

router.get("/menu", c.menu);
router.get("/config", c.config);

router.post("/pedidos", botGuard, c.crear);
router.get("/pedidos", c.porTelefono);
router.get("/pedidos/:codigo", c.pedido);
router.post("/pedidos/:codigo/calificacion", c.calificar);
router.post("/pedidos/:codigo/comprobante", c.comprobante);

router.post("/pedidos/:codigo/pagos/intento", c.pagoIntento);
router.post("/pedidos/:codigo/pagos/confirmar", c.pagoConfirmar);
router.get("/pedidos/:codigo/pagos/estado", c.pagoEstado);

// Webhooks de pasarelas
router.post("/pagos/stripe/webhook", c.stripeWebhook);
router.post("/pagos/payphone/confirmar", c.payphoneConfirmar);

router.post("/agenda", botGuard, c.agenda);

// WhatsApp Business API (verificacion + eventos)
router.get("/whatsapp/webhook", c.whatsappVerificar);
router.post("/whatsapp/webhook", c.whatsappRecibir);

// POS y panel de la tienda (x-admin-token)
router.post("/pos/ventas", requiereAdminToken, c.posVenta);
router.get("/admin/pedidos", requiereAdminToken, c.adminListar);
router.get("/admin/pedidos/:codigo", requiereAdminToken, c.adminDetalle);
router.post("/admin/pedidos/:codigo/comprobante/verificar", requiereAdminToken, c.adminVerificarComprobante);
router.patch("/admin/pedidos/:codigo/estado", requiereAdminToken, c.adminEstado);

module.exports = router;
