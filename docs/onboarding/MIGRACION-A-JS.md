# Migración a JavaScript (origen de cada carpeta)

Este documento explica **de dónde salió cada parte** de `MrWuauGolosinas` y qué se
descartó. Es la contraparte del `MIGRACION-A-JS.md` de `ClinicaDentalGold`.

## Repositorios de origen

| Origen | Qué aportó | Estado |
| --- | --- | --- |
| `D:\DEV\LABS\Clients\MrWuauWuau` | Sitio cinematográfico (`platform/site`), tienda glass (`apps/client`), backend Express + módulos, packages, assets WebP, `openapi.yaml` | Activo |
| `D:\DEV\LABS\Workspace\Clients\MR_WUAU` | 35 imágenes de marca en alta resolución, GEVIS (3 portales + 66 módulos TAOS), `nucleo_tiempo_real` (endpoints, esquema, integraciones) | Referencia |
| `D:\DEV\LABS\Clients\ClinicaDentalGold` | **Esqueleto** de carpetas, nombres, scripts y convenciones (no contenido clínico) | Plantilla |

## Mapa de origen → destino

| Destino | Origen | Tratamiento |
| --- | --- | --- |
| `apps/web/public/site/` | `MrWuauWuau/platform/site/` | Copia directa (17 páginas + `assets/css/style.css` + `assets/js`) |
| `apps/web/public/tienda/` | `MrWuauWuau/apps/client/` | Copia directa (incluye `css/tienda.css`, `responsive.css`, `data/menu.json`) |
| `apps/web/panel/` | `MrWuauWuau/platform/site/admin/` | Copia + corrección de rutas a `../public/site/assets` |
| `apps/web/public/mobile/` | `MrWuauWuau/platform/site/staff/` | Copia + corrección de rutas |
| `apps/web/public/portales/` | **Nuevo** (shell basado en GEVIS) | 9 HTML + `portal-shell.js` + bridge + `tema-suave.css` |
| `apps/web/public/assets/pictures/` | `MR_WUAU/assets/` | 35 imágenes de alta resolución |
| `apps/web/static/css` | `MrWuauWuau/packages/ui/css/` | Copia (tokens, theme, base, components) + utilities/pages-extra propios |
| `apps/web/static/js` | `MrWuauWuau/packages/ui/js/` | Copia + `guard.js` + `sidebar.js` propios |
| `backend/src/modules/pedidos/precios.js` | `MrWuauWuau/backend/modules/tienda/tienda.pricing.js` | Portado de ESM a CommonJS, con cupones |
| `backend/src/modules/{catalogo,pedidos}` | `tienda.service.js` + `nucleo_tiempo_real/endpoints` | Reescrito sobre la persistencia única |
| `backend/src/api_gateway/src/*` | Esqueleto ClinicaDentalGold | Controllers y middlewares propios |
| `backend/src/{workers,automation,bus_eventos,integrations,billing}` | `nucleo_tiempo_real/*` | Estructura + conectores de referencia |
| `database/schema.sql` | `nucleo_tiempo_real/backend_api/database/schema.sql` + tienda | Rediseñado para golosinas |
| `packages/*` | `MrWuauWuau/packages/*` + `ClinicaDentalGold/packages` | Estructura y utilidades |
| `services/ai` | `MrWuauWuau/backend/ai_models` | Reimplementado con `node:http` |
| `infra/*`, `.github/*`, `scripts/*` | `ClinicaDentalGold` | Replicados y adaptados |

## Qué se descartó (y por qué)

| Elemento | Motivo |
| --- | --- |
| Contenido clínico de ClinicaDentalGold (odontograma, PACS, DICOM, periodontograma, seguros, LIS/HL7, IESS) | No aplica al negocio de golosinas |
| `platform/imports/gevis/` como carpeta | Se distribuyó: `assets` → pictures, `web_bussines` → referencia, `portals` → portales, `backend-ref` → contract de `integrations` |
| `apps/web_public/web_landing` (versión previa del tema) | Reemplazada por `platform/site` (más nueva y completa) |
| `nucleo_tiempo_real` como backend ejecutable | Era SQLite; su valor es el contrato de endpoints y el esquema |
| `apps/client/data/menu.json` duplicado | Vive en `packages/shared/data/catalogos/menu.json` y en `apps/web/public/tienda/data/` (offline) |

## Ajustes aplicados al copiar

1. Rutas de `panel/` y `mobile/` reescritas a `/public/site/assets/...`.
2. `site/assets/js/config.js` con `API_BASE=""` (mismo origen que el Express).
3. `portal.css` copiado a `packages/ui_compartida/estilos/`.
4. Ubicación única de la persistencia: `backend/src/db/store.js`.

## Validación

```bash
npm run check
npm test
npm run test:portales
```
