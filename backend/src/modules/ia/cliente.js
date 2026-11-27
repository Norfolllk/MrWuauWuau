// Cliente del servicio de IA (CommonJS) con fallback local deterministico.
"use strict";

const config = require("../../config");
const catalogo = require("../catalogo/catalogo");

function mapaProductos() {
  return (catalogo.menu().products || []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    categoria: p.categoria,
    precio: p.precio,
    tags: p.tags || []
  }));
}

function localPredecir({ serie = [], dias = 7 } = {}) {
  const valores = serie.map(Number).filter((n) => Number.isFinite(n));
  if (!valores.length) return { ok: false, motivo: "serie_vacia", proyeccion: [] };
  const ventana = valores.slice(-7);
  const media = ventana.reduce((s, v) => s + v, 0) / ventana.length;
  const tendencia = ventana.length > 1 ? (ventana[ventana.length - 1] - ventana[0]) / ventana.length : 0;
  const total = Math.min(30, Math.max(1, Math.trunc(Number(dias)) || 7));
  const proyeccion = Array.from({ length: total }, (_, i) =>
    Math.max(0, Math.round((media + tendencia * (i + 1)) * 100) / 100)
  );
  return { ok: true, media: Math.round(media * 100) / 100, tendencia: Math.round(tendencia * 100) / 100, proyeccion };
}

function localRecomendar({ productos = [], historial = [], limite = 3 } = {}) {
  const lista = productos.length ? productos : mapaProductos();
  const vistos = new Set(historial.map((h) => String(h.producto_id || h.id)));
  const porCategoria = new Map();
  historial.forEach((h) => {
    const cat = h.categoria || "otros";
    porCategoria.set(cat, (porCategoria.get(cat) || 0) + 1);
  });
  const recomendaciones = lista
    .filter((p) => !vistos.has(String(p.id)))
    .map((p) => ({
      id: p.id,
      nombre: p.nombre,
      precio: p.precio,
      categoria: p.categoria,
      score: (porCategoria.get(p.categoria) || 0) * 2 + ((p.tags || []).includes("favorito") ? 1 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(10, Math.max(1, Number(limite) || 3)));
  return { ok: true, recomendaciones };
}

function localProcesar({ texto = "" } = {}) {
  const tokens = String(texto || "").split(/\s+/).filter(Boolean);
  return { ok: true, tokens: tokens.length, categorias: ["texto"] };
}

async function remoto(ruta, cuerpo) {
  if (!config.ia.url) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), config.ia.timeout);
  try {
    const res = await fetch(config.ia.url.replace(/\/+$/, "") + ruta, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.ia.apiKey ? { Authorization: "Bearer " + config.ia.apiKey } : {})
      },
      body: JSON.stringify(cuerpo || {}),
      signal: ctl.signal
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data && data.ok !== false ? data : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function predecir(cuerpo = {}) {
  const r = await remoto("/prediccion", cuerpo);
  return r ? { ...r, fuente: "remoto" } : { ...localPredecir(cuerpo), fuente: "local" };
}

async function recomendar(cuerpo = {}) {
  const r = await remoto("/recomendacion", cuerpo);
  return r ? { ...r, fuente: "remoto" } : { ...localRecomendar(cuerpo), fuente: "local" };
}

async function procesar(cuerpo = {}) {
  const r = await remoto("/procesamiento", cuerpo);
  return r ? { ...r, fuente: "remoto" } : { ...localProcesar(cuerpo), fuente: "local" };
}

function estado() {
  return {
    configurado: Boolean(config.ia.url),
    url: config.ia.url || null,
    timeoutMs: config.ia.timeout,
    fallbackLocal: true
  };
}

module.exports = { predecir, recomendar, procesar, estado, localPredecir, localRecomendar, localProcesar, mapaProductos };
