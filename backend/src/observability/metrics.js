// Metricas Prometheus minimas (sin dependencias).
"use strict";

const inicio = Date.now();
let peticiones = 0;
let errores = 0;

function middleware(req, res, next) {
  peticiones += 1;
  res.on("finish", () => {
    if (res.statusCode >= 500) errores += 1;
  });
  next();
}

function render() {
  const memoria = process.memoryUsage();
  return [
    "# HELP ww_uptime_seconds Tiempo encendido del proceso",
    "# TYPE ww_uptime_seconds gauge",
    "ww_uptime_seconds " + Math.round((Date.now() - inicio) / 1000),
    "# HELP ww_requests_total Peticiones HTTP atendidas",
    "# TYPE ww_requests_total counter",
    "ww_requests_total " + peticiones,
    "# HELP ww_errors_total Respuestas HTTP 5xx",
    "# TYPE ww_errors_total counter",
    "ww_errors_total " + errores,
    "# HELP ww_memory_rss_bytes Memoria residente",
    "# TYPE ww_memory_rss_bytes gauge",
    "ww_memory_rss_bytes " + memoria.rss,
    "# HELP ww_memory_heap_used_bytes Heap usado",
    "# TYPE ww_memory_heap_used_bytes gauge",
    "ww_memory_heap_used_bytes " + memoria.heapUsed,
    ""
  ].join("\n");
}

module.exports = { middleware, render };
