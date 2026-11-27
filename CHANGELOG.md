# Changelog

## 1.0.0 - 2026-11-23

Primera versión del monorepo `MrWuauGolosinas`, replicando el esqueleto de
`ClinicaDentalGold` con el contenido de `MrWuauWuau` y `MR_WUAU`.

### Añadido

- Monorepo con workspaces `apps/web`, `backend`, `packages/shared`.
- Sitio público cinematográfico (`/site/`) y tienda glassmorphism (`/tienda/`).
- 9 portales por rol (`/portales/`) con shell compartido y bridge API.
- Panel de administración (`/panel/`) y Staff PWA (`/mobile/`).
- Backend Express con `/api/v1`, `/api/public`, `/api/auth`, `/api/admin`, `/api/staff`.
- Calculo de precios en servidor (puro y probado).
- Persistencia JSON (`USE_MEMORY=true`) y esquema PostgreSQL con migraciones.
- Servicio de IA (`services/ai`) con predicción y recomendación.
- Configuración de Vercel, Render, Docker, K8s y Terraform.
- 16 tests (precios + integración), smoke de portales y de seguridad.

## 1.1.0 - 2026-11-23

### Completado (paridad funcional con MrWuauWuau)

- **Reservas de eventos reales** en `POST /api/v1/tienda/agenda`: validación,
  persistencia en `reservas`, id `AG-XXXXXX` y enlace de WhatsApp.
- **Pasarelas de pago**: `mock` (solo desarrollo), Stripe Checkout y Payphone
  (`Prepare`/`Confirm`) en `backend/src/modules/pedidos/pagos.js`; intento ligado
  al pedido, confirmación del `mock` validada y consulta de estado externo.
- **WhatsApp Business API**: notificaciones de pedido/comprobante, webhook
  `GET/POST /api/v1/tienda/whatsapp/webhook` con verificación de token y firma.
- **Comprobantes**: validación de MIME real (JPG/PNG/WEBP/PDF), límite 3 MB y
  `dataUrl` solo visible para el panel autenticado.
- **Config de tienda** enriquecida: `pasarela`, `estados`, `metodosPago`, `zonas`,
  `whatsappApi` y `banco` (la UI de tarjeta ya se habilita correctamente).
- **Seguridad**: el cliente no puede crear pedidos pagados; token admin con
  comparación en tiempo constante y deshabilitado en producción sin `ADMIN_TOKEN`;
  `JWT_SECRET` obligatorio en producción; `trust proxy` numérico.
- **Tests**: 24 pruebas de backend (tienda, pagos, agenda, comprobantes, POS),
  prueba de carga y specs Playwright; fixtures y runbook de despacho.
- **UI**: se conserva el estilo visual; el comprobante del panel se escapa para
  evitar XSS almacenado.

## 1.2.0 - 2026-11-23

### Corregido y completado

- **Entry points de paquetes**: `@mrwuau/shared`, `@mrwuau/ui_compartida`,
  `@mrwuau/pdf_templates`, `@mrwuau/emails` y `@mrwuau/i18n` importaban rutas
  inexistentes. Ahora resuelven y se prueban.
- **Manifiestos**: `package.json` para todos los paquetes (`sdk-js`, `cli`,
  `types`, `utils`, `tools`, `config`, `assets`, etc.).
- **Nuevo paquete `@mrwuau/tools`**: paginado, orden, agrupado, suma, CSV y fechas.
- **Prueba de paquetes**: `test/unit/paquetes.test.mjs` valida todas las entradas.
- **Pruebas recuperadas**: `calculo-combos.test.mjs` y `pagos.test.mjs` apuntan a
  `backend/src/modules/pedidos/*`; se añadió `test/unit/ai.test.mjs` (58 tests unitarios).
- **Scripts de seguridad**: `crear-usuario.mjs` y `rotar-clave.mjs` resuelven
  correctamente `backend/src/db/store` y `backend/src/config`.
- **Capa de servicios**: `backend/services/src/models` ahora resuelve los módulos
  canónicos (`../../../src/modules/...`).
- **UI compartida**: partials y plantilla base con marca Mr. WuauWuau y rutas válidas.
- **Limpieza**: eliminados 69 directorios vacíos del scaffold y el `package.json`
  redundante de `apps/web/public/tienda`.
- **Robots**: retirada la referencia a un `sitemap.xml` inexistente.
- **Verificación**: 0 archivos de 0 bytes, 0 directorios vacíos y 0 referencias locales rotas.

## 1.3.0 - 2026-11-24

### Integraciones y producción

- **PostgreSQL real**: persistencia en `app_state` (JSONB) con carga al arrancar,
  volcado con debounce, `flush()` en apagado, fallback a JSON y `npm run db:verify`.
  Migraciones y seed validados contra PostgreSQL 16.
- **SRI / facturación electrónica**: clave de acceso (49 dígitos, módulo 11), XML
  1.1.0, IVA configurable, firmador externo, SOAP de recepción/autorización, cola,
  RIDE y modo dev simulado (`dev_simulada`). Rutas `/api/v1/facturacion/*`.
- **IA integrada**: cliente con servicio remoto y fallback local, rutas
  `/api/v1/ia/{estado,prediccion,recomendacion,procesamiento}`.
- **Webhooks de pago**: Stripe con verificación HMAC y tolerancia, Payphone con
  confirmación; idempotencia y sin duplicar movimientos de caja.
- **Seguridad**: Helmet, JWT admin para el panel de tienda, bloqueo de login
  (5 intentos/15 min), política de contraseña y PIN; `/metrics` Prometheus.
- **Infra**: Docker dev/prod completos, K8s (API, web, DB, IA, ingress, HPA,
  secret de ejemplo), Terraform VPC/RDS/ECS/ALB, CI con jobs de tests, E2E,
  PostgreSQL, Docker y auditoría.
- **Tests**: 46 backend, 80 unitarios, 9 E2E; PostgreSQL verificado de punta a punta.

## 1.4.0 - 2026-11-25

### Endurecimiento de seguridad

- **Cifrado en reposo**: estado completo (PII, pedidos, comprobantes) cifrado con
  AES-256-GCM; `ENCRYPTION_KEY` obligatorio en producción.
- **Acceso por registro**: tracking y pagos de la tienda y del sitio usan token
  firmado con caducidad (`ENLACE_SECRET`, `ENLACE_TTL_DIAS`).
- **Sesiones**: refresh en cookie HttpOnly/Secure/SameSite; access en memoria;
  revocación inmediata por `sesionVersion`; bloqueo 5/15 min; actividad de seguridad.
- **RLS**: migración `005_rls.sql` + `npm run test:rls`; verificado en PostgreSQL 16.
- **Bordes**: HTTPS forzado, CORS/Origin estricto, `json escape`, `/public` sin
  exponer README/package.json/Dockerfile, rate limit en facturación/IA, botGuard,
  límite 6 MB, cabeceras nginx/Helmet.
- **Producción**: `ADMIN_PASSWORD` fuerte obligatorio; `ENCRYPTION_KEY` añadido a
  Compose/K8s/Terraform; `DB_SSL_CA` y verificación TLS de PostgreSQL.
- **Dependencias/secretos**: `npm audit` 0 vulnerabilidades; escaneo de secretos en CI.
- **Tests**: 54 backend, 88 unitarios, 18 E2E, smoke/portales/seguridad/load (100).
