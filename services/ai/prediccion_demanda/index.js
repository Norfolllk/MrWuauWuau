// Prediccion de demanda (ESM): replica la logica del servicio.
export function predecir(serie, dias = 7) {
  const v = (serie || []).map(Number).filter(Number.isFinite);
  if (!v.length) return { ok: false, proyeccion: [] };
  const ventana = v.slice(-7);
  const media = ventana.reduce((s, x) => s + x, 0) / ventana.length;
  const tendencia = ventana.length > 1 ? (ventana.at(-1) - ventana[0]) / ventana.length : 0;
  return { ok: true, media, tendencia, proyeccion: Array.from({ length: dias }, (_, i) => Math.max(0, media + tendencia * (i + 1))) };
}
