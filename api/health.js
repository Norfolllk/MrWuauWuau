// Vercel Function: health check del API.
"use strict";

module.exports = async function handler(req, res) {
  if (process.env.BACKEND_URL) {
    try {
      const r = await fetch(process.env.BACKEND_URL.replace(/\/+$/, "") + "/api/v1/health");
      const d = await r.json();
      return res.status(r.status).json(d);
    } catch (e) {
      return res.status(502).json({ status: "down", error: "backend_no_disponible" });
    }
  }
  try {
    const store = require("../backend/src/db/store");
    const persistencia = await store.inicializar();
    const d = store.cargar();
    const degradado = persistencia.modo === "json-fallback" || Boolean(persistencia.ultimoError);
    res.status(degradado ? 503 : 200).json({
      status: degradado ? "degraded" : "ok",
      persistencia: persistencia.modo,
      productos: d.productos.length,
      pedidos: d.pedidos.length,
      hora: new Date().toISOString()
    });
  } catch (e) {
    res.status(500).json({ status: "error", error: String(e.message || e) });
  }
};
