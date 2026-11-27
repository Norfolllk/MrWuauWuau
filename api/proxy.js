// Vercel Function: proxy /api/v1/* hacia el backend Express.
// - Si BACKEND_URL esta definido, reenvia la peticion alli (backend en Render).
// - Si no, ejecuta el backend local (Express) dentro de la funcion.
"use strict";

const BACKEND_URL = process.env.BACKEND_URL || "";

function reconstruirUrl(req) {
  // vercel.json reescribe /api/v1/:path* -> /api/proxy?path=:path*
  const url = new URL(req.url, "http://localhost");
  const partes = url.searchParams.getAll("path");
  url.searchParams.delete("path");
  const resto = partes.join("/");
  const query = url.searchParams.toString();
  return "/api/v1/" + resto + (query ? "?" + query : "");
}

module.exports = async function handler(req, res) {
  req.url = reconstruirUrl(req);

  if (BACKEND_URL) {
    try {
      const destino = BACKEND_URL.replace(/\/+$/, "") + req.url;
      const opciones = { method: req.method, headers: { ...req.headers, host: new URL(BACKEND_URL).host } };
      if (req.method !== "GET" && req.method !== "HEAD") {
        opciones.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
        opciones.headers["content-type"] = "application/json";
      }
      const r = await fetch(destino, opciones);
      const texto = await r.text();
      res.status(r.status);
      res.setHeader("content-type", r.headers.get("content-type") || "application/json");
      return res.send(texto);
    } catch (e) {
      res.status(502).json({ error: { code: "backend_no_disponible", message: "No se pudo contactar el backend." } });
      return;
    }
  }

  const app = require("../backend/src/app");
  return app(req, res);
};
