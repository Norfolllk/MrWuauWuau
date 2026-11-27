# Mr. WuauWuau Golosinas

Plataforma de **Mr. WuauWuau** (frutas enchiladas, gomitas y chamoy casero - Quito, Ecuador) en versión clásica: **sin React, sin Next.js, sin TypeScript, sin Tailwind y sin bundler**. Frontend multipágina con ES Modules, backend Node.js CommonJS y PostgreSQL.

## Arranque rápido

```bash
cp .env.example .env
npm install
npm run dev            # API + sitio en http://localhost:4000
```

Abre <http://localhost:4000/> y elige destino:

| Ruta | Contenido |
| --- | --- |
| `/site/` | Sitio público cinematográfico (17 páginas) |
| `/tienda/` | Tienda: catálogo, personalizador de picor, carrito, checkout, seguimiento, POS |
| `/portales/` | 9 portales por rol |
| `/panel/` | Panel de administración |
| `/mobile/` | Staff PWA |
| `/login.html` | Acceso admin / staff |

Demo: `admin / 1234` · `Staff Prueba / 7391`.

Sin PostgreSQL: `USE_MEMORY=true` (por defecto) persiste en `backend/.data/store.json`.
Con PostgreSQL: `USE_MEMORY=false` + `DB_*`, luego `npm run db:migrate && npm run db:seed`.

## Arquitectura

| Carpeta | Stack | Rol |
| --- | --- | --- |
| `apps/web` | HTML5 + CSS3 + ES Modules | Sitio, tienda, portales, panel y staff |
| `apps/web/public/site` | HTML + JS | Sitio institucional cinematográfico |
| `apps/web/public/tienda` | HTML + JS | Storefront glassmorphism + admin + POS |
| `apps/web/public/portales` | HTML + JS | 9 portales por rol (solo lectura) |
| `apps/web/panel` | HTML + JS | 21 módulos de administración |
| `apps/web/public/mobile` | PWA | Staff: entregas, checklist, turno |
| `backend` | Node.js + Express (JS) | API REST v1 + `/api/public` + `/api/admin` + `/api/staff` |
| `backend/src/modules` | Node CommonJS | Dominio: `catalogo`, `pedidos` (precios, pagos, reservas), `equipo` (auth), `facturacion` (SRI) e `ia` |
| `backend/src/api_gateway/src` | Node CommonJS | HTTP: controllers (admin, tienda, público, staff, portales, facturación, IA), middlewares y rutas |
| `backend/src/observability` | Node CommonJS | Métricas Prometheus en `/metrics` |
| `packages/{ui_compartida,pdf_templates,emails,tools,utils,sdk-js,cli,types,config,i18n,shared}` | JS / HTML / CSS | Componentes, plantillas y utilidades |
| `packages/shared` | ESM + JSDoc | Reglas, validaciones, catálogo e i18n |
| `database` | PostgreSQL | `schema.sql` + migraciones + rollback |
| `services/ai` | Node (`node:http`) | Predicción de demanda, recomendación, procesamiento |
| `infra` | Docker / K8s / Terraform / nginx | Despliegue |
| `api` | Vercel Functions | Proxy `/api/v1/*` y health |

## API

Superficies:

| Prefijo | Consumidor | Envelope |
| --- | --- | --- |
| `/api/v1/tienda/*` | Tienda | `{ data }` |
| `/api/v1/health` | Todos | plano |
| `/api/public/*` | Sitio y portales | plano |
| `/api/auth/*` | Login | plano (tokens) |
| `/api/admin/*` | Panel | plano (Bearer admin) |
| `/api/staff/*` | Staff PWA | plano (Bearer staff) |

Contrato completo: [`docs/api-specs/openapi.yaml`](docs/api-specs/openapi.yaml).

## Seguridad en producción

- `JWT_SECRET` es obligatorio (mínimo 32 caracteres); la app no arranca sin él.
- `ENCRYPTION_KEY` es obligatorio en producción: cifra el estado en reposo con AES-256-GCM.
- `ADMIN_PASSWORD` debe ser fuerte; `1234` o menos de 8 caracteres aborta el arranque.
- `ADMIN_TOKEN` es obligatorio para habilitar `/tienda/admin` y el POS. Sin él, el
  panel queda deshabilitado (no se acepta "cualquier token").
- `DEMO_AUTH` se desactiva automáticamente con `NODE_ENV=production`.
- `PAYMENT_PROVIDER=mock` deja de funcionar en producción: configura Stripe o Payphone.
- Los comprobantes se validan por MIME y su `dataUrl` solo se entrega al panel autenticado.
- Helmet añade cabeceras; HTTPS es obligatorio en producción y CORS/Origin está restringido.
- El refresh viaja en cookie HttpOnly/Secure/SameSite; el access token vive en memoria.
- Login bloqueado 15 min tras 5 fallos; sesiones revocables por usuario.
- Tracking y pagos públicos usan **token firmado con caducidad** (30 días por defecto).
- El panel de la tienda acepta `Authorization: Bearer <JWT admin>` o `x-admin-token`.
- Webhooks: Stripe exige `STRIPE_WEBHOOK_SECRET`; Payphone valida contra su API.
- RLS habilitado en tablas sensibles; se verifica con `npm run test:rls`.
- Facturación SRI: en desarrollo se simula; en producción requiere `SRI_RUC`,
  `SRI_FIRMADOR_URL` y las URLs SOAP del SRI.

## Tests

```bash
npm run check              # node --check de todo el JavaScript
npm test                   # 54 tests de backend (API, tienda, pagos, SRI, IA, webhooks, RLS, cifrado, seguridad)
npm run test:unit          # 88 tests (API + tienda + paquetes + IA + PostgreSQL fake)
npm run db:verify          # verifica persistencia (JSON o PostgreSQL)
npm run test:portales      # smoke de los 9 portales y páginas públicas
npm run test:load          # carga: 100 pedidos concurrentes
npm run test:e2e           # Playwright: 18 pruebas (escritorio + móvil)
npm run test:secrets       # escaneo de secretos
npm run test:rls           # RLS en PostgreSQL (si USE_MEMORY=false)
node test/smoke/api-smoke.mjs
node test/security/cabeceras.mjs
```

## Despliegue

- **Vercel** (web + API): framework Other, build `npm run vercel-build`, output `apps/web`. `vercel.json` reescribe `/site`, `/tienda`, `/portales`, `/mobile`, `/assets` y `/api/v1/*`.
- **Render** (solo PostgreSQL): `render.yaml`.
- **Docker**: `docker compose --env-file .env.docker up --build` (ver `infra/`).

## Documentación

- [`docs/onboarding/MIGRACION-A-JS.md`](docs/onboarding/MIGRACION-A-JS.md) — de dónde salió cada carpeta.
- [`docs/architecture/COMPARACION-UBICACIONES.md`](docs/architecture/COMPARACION-UBICACIONES.md) — matriz origen → destino.
- [`docs/portales/README.md`](docs/portales/README.md) — los 9 roles.
- [`docs/runbooks/`](docs/runbooks/) — despliegue, respaldos e incidentes.

## Origen

Esqueleto replicado de `ClinicaDentalGold`, con contenido y anexos de:

- `D:\DEV\LABS\Clients\MrWuauWuau` — sitio cinematográfico, tienda glass, backend Express, packages.
- `D:\DEV\LABS\Workspace\Clients\MR_WUAU` — 35 imágenes de marca en alta, GEVIS (portales y módulos), `nucleo_tiempo_real`.
