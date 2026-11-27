// Procesamiento de texto (ESM).
export function normalizar(texto) {
  return String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
export function tokens(texto) {
  return normalizar(texto).split(/\s+/).filter(Boolean);
}
