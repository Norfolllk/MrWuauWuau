// Rutas de autenticacion de portales.
"use strict";

const express = require("express");
const c = require("../controllers/portal-auth.controller");
const { requierePortal } = require("../middlewares");

const router = express.Router();
router.post("/auth", c.login);
router.post("/logout", c.logout);
router.get("/me", requierePortal, c.me);

module.exports = router;
