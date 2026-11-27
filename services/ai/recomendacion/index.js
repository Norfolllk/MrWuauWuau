// Recomendacion (ESM).
export function recomendar(productos = [], historial = [], limite = 3) {
  const vistos = new Set(historial.map((h) => String(h.producto_id || h.id)));
  const cat = new Map();
  historial.forEach((h) => cat.set(h.categoria || "otros", (cat.get(h.categoria || "otros") || 0) + 1));
  return productos
    .filter((p) => !vistos.has(String(p.id)))
    .map((p) => ({ ...p, score: (cat.get(p.categoria) || 0) * 2 + ((p.tags || []).includes("favorito") ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limite);
}
