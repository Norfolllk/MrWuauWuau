# Changelog de documentación

- 2026-11-23: creación del esqueleto documental y matriz de migración.
- 2026-11-23: paridad funcional de la tienda con MrWuauWuau (agenda, pagos
  Stripe/Payphone, WhatsApp, comprobantes validados, seguridad del panel).
- 2026-11-23: entradas de `packages/*` corregidas (`shared`, `ui_compartida`,
  `pdf_templates`, `emails`, `i18n`), manifiestos `package.json` añadidos,
  nuevo `@mrwuau/tools`, prueba `test/unit/paquetes.test.mjs` y limpieza de
  directorios vacíos.
- 2026-11-24: persistencia PostgreSQL (`app_state`) verificada, facturación SRI
  (clave/XML/SOAP/RIDE/cola), IA integrada con fallback, webhooks Stripe/Payphone,
  seguridad (Helmet/JWT/bloqueo), métricas `/metrics`, infra Docker/K8s/Terraform/CI
  completa y E2E de panel, portales y staff.
- 2026-11-25: endurecimiento de seguridad: cifrado AES-256-GCM en reposo, tokens
  firmados con caducidad para tracking/pagos, cookies HttpOnly, revocación de
  sesiones, RLS verificado en PostgreSQL, HTTPS/CORS/origen estricto, whitelists
  de campos, escaneo de secretos y auditoría de dependencias.
