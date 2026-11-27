# Seguridad

## Autenticación y sesión

- **Admin**: `POST /api/auth/admin` con `{ usuario, password }`.
- **Staff**: `POST /api/auth/staff` con `{ nombre, pin }` (PIN hasheado con bcrypt).
- `access` es un JWT (`JWT_SECRET`, 8 h). El refresh (30 d) viaja en una cookie
  `HttpOnly`, `Secure` en producción y `SameSite` configurable; **no se guarda en JS**.
- El access token vive en memoria; el panel/staff no persisten refresh en storage.
- Bloqueo tras 5 intentos fallidos (15 min) por usuario; eventos en `actividad` (`seguridad`).
- Portales: login con contrasena compartida demo, cookie `HttpOnly` y bloqueo de fuerza bruta 5/15 min por rol.
- `sesionVersion` permite revocar todas las sesiones de un usuario al instante:
  `POST /api/admin/usuarios/:id/revocar`.

## Protección de endpoints

- `/api/admin/*`: `Bearer` admin + rate limit.
- `/api/staff/*`: `Bearer` staff o admin; entregas limitadas a pedidos de hoy/asignados.
- `/api/v1/tienda/admin/*`, `/tienda/pos/*`, `/facturacion/*`: JWT admin **o**
  `x-admin-token` (comparación en tiempo constante).
- `/api/v1/ia/prediccion`: token admin; recomendación/procesamiento públicos con rate limit.
- Tracking/pagos públicos exigen un **token firmado con caducidad**; no basta el código.
- Los endpoints públicos devuelven solo los datos necesarios (sin dirección ni PII).

## Cabeceras, HTTPS y CORS

- Helmet + cabeceras en nginx/Vercel (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, HSTS).
- En producción, HTTP se redirige a HTTPS (se respetan `X-Forwarded-Proto` y proxies
  de confianza); health/metrics quedan exentos para sondas internas.
- CORS por lista de orígenes; escrituras con `Origin` no permitido se rechazan (CSRF/origen).
- Solo se sirven rutas públicas: `/site`, `/tienda`, `/portales`, `/mobile`, `/assets`,
  `/panel`, `/static`, `/public`, `login.html`, `404.html`. No se expone el árbol `apps/web`.

## Secretos y cifrado

- `.env` nunca se commitea; `scripts/ci/escanear-secretos.mjs` falla ante claves evidentes.
- `ENCRYPTION_KEY` (32 bytes base64/hex o passphrase >= 32) cifra el estado con
  AES-256-GCM en JSON y PostgreSQL (`app_state`). Es obligatorio en producción.
- `BCRYPT_ROUNDS` controla el coste de hash de PIN y contraseñas.
- `ADMIN_PASSWORD` débil (`1234` o < 8) aborta el arranque en producción.

## Base de datos

- PostgreSQL con TLS verificado (`DB_SSL`, `DB_SSL_CA`; nunca `rejectUnauthorized:false`).
- RLS en `usuarios`, `refresh_tokens`, `clientes`, `pedidos`, `pagos` y `comprobantes`
  (migración `005_rls.sql`); helper `backend/src/db/rls.js` fija `app.rol`/`app.usuario_id`.
- Consultas siempre parametrizadas; sin SQL dinámico con datos de usuario.

## Archivos y abuso

- Comprobantes: JPG/PNG/WEBP/PDF, máximo 3 MB; body JSON 6 MB.
- Rate limit por ruta + bloqueo de login; `botGuard` (honeypot/tiempo mínimo) en
  pedidos y postulaciones públicas.
- `/metrics` Prometheus para vigilancia; logs de actividad y eventos de seguridad.

## Verificación

```bash
npm run test:security   # cabeceras
npm run test:secrets    # escaneo de secretos
npm run test:rls        # RLS (con USE_MEMORY=false)
npm test                # 54 pruebas backend
npm run test:unit       # 88 pruebas
npm run test:e2e        # 18 E2E
```
