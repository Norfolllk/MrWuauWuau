# Comparación de ubicaciones (matriz origen → destino)

Matriz de cobertura: qué archivo/recurso de los repositorios de origen terminó en
`MrWuauGolosinas` y en qué estado.

## 1. Sitio público

| Origen | Destino | Estado |
| --- | --- | --- |
| `platform/site/index.html` | `apps/web/public/site/index.html` | Copiado |
| `platform/site/{catalogo,galeria,nosotros,contacto,preguntas-frecuentes,seguimiento,testimonios,agendar_servicio,trabaja-con-nosotros,404}.html` | `apps/web/public/site/` | Copiado |
| `platform/site/politica-*.html`, `terminos-condiciones.html` | `apps/web/public/site/` | Copiado |
| `platform/site/assets/css/style.css` | igual | Copiado |
| `platform/site/assets/css/portal.css` | igual | Copiado |
| `platform/site/assets/js/{config,api,main,site,portal}.js` | igual | Copiado; `config.js` ajustado a mismo origen |
| `platform/site/assets/img/*.webp` (20) | igual | Copiado |
| `platform/site/admin/*` | `apps/web/panel/` | Copiado + rutas corregidas |
| `platform/site/staff/*` | `apps/web/public/mobile/` | Copiado + rutas corregidas |

## 2. Tienda

| Origen | Destino | Estado |
| --- | --- | --- |
| `apps/client/index.html`, `seguimiento.html` | `apps/web/public/tienda/` | Copiado |
| `apps/client/{catalogo,carrito,pedidos,agendar,admin}/` | `apps/web/public/tienda/` | Copiado |
| `apps/client/css/tienda.css`, `responsive.css` | igual | Copiado |
| `apps/client/js/**` | igual | Copiado |
| `apps/client/data/menu.json` | `packages/shared/data/catalogos/menu.json` | Copiado (fuente de verdad) |
| `apps/client/assets/img/*.webp` (20) | igual | Copiado |

## 3. Portales (nuevo)

| Origen | Destino | Estado |
| --- | --- | --- |
| `MR_WUAU/gevis_system/portal_*` (3 portales) | `apps/web/public/portales/` | Shell reescrito; lógica de módulos referenciada |
| `ClinicaDentalGold/apps/web/public/portales/{portal-tools.js,portal-api-bridge.js,tema-suave.css}` | `apps/web/public/portales/` | Patrón replicado (contenido propio) |
| 9 roles | `portal-{titular,operaciones,calidad,marketing,produccion,proveedor,afiliado,colaborador,cliente}.html` | Nuevos |

## 4. Backend

| Origen | Destino | Estado |
| --- | --- | --- |
| `MrWuauWuau/backend/modules/tienda/tienda.pricing.js` | `backend/src/modules/pedidos/precios.js` | Portado a CJS |
| `MrWuauWuau/backend/modules/tienda/tienda.service.js` | `backend/src/modules/pedidos/pedidos.js` | Reescrito y ampliado (agenda, pagos, WhatsApp, seguridad) |
| `MR_WUAU/nucleo_tiempo_real/backend_api/endpoints/*` | `backend/src/modules/*` | Contrato de referencia |
| `MR_WUAU/nucleo_tiempo_real/backend_api/database/schema.sql` | `database/schema.sql` | Rediseñado |
| `ClinicaDentalGold/backend/{api_gateway,src,services}` | `backend/` | Estructura replicada |
| `MrWuauWuau/openapi.yaml` | `docs/api-specs/openapi.yaml` | Copiado (referencia) |

## 5. Packages y servicios

| Origen | Destino | Estado |
| --- | --- | --- |
| `MrWuauWuau/packages/{ui,ui-compartida,shared,tools,data,assets}` | `packages/*` | Estructura + utilidades |
| `MrWuauWuau/backend/ai_models` | `services/ai` | Reimplementado |
| `ClinicaDentalGold/packages/{pdf_templates,emails,i18n,cli,sdk-js,types,config}` | `packages/*` | Estructura + implementaciones mínimas |

## 6. Infraestructura y CI

| Origen | Destino | Estado |
| --- | --- | --- |
| `ClinicaDentalGold/{docker-compose.yml,Dockerfile.backend-api,vercel.json,render.yaml}` | raíz | Adaptados |
| `ClinicaDentalGold/.github/**` | `.github/` | Adaptado |
| `ClinicaDentalGold/infra/**` | `infra/` | Docker + K8s + nginx + monitoring + terraform |
| `ClinicaDentalGold/scripts/**` | `scripts/` | Adaptado |
| `ClinicaDentalGold/test/**` | `test/` | Smoke + seguridad + unit |

## Cobertura de anexos

| Anexo | Total | Ubicación |
| --- | --- | --- |
| Imágenes de marca alta resolución (`MR_WUAU/assets`) | 35 | `apps/web/public/assets/pictures/` |
| Imágenes WebP optimizadas (`platform/site/assets/img`) | 20 | `apps/web/public/site/assets/img/` y `tienda/assets/img/` |
| Historias (`MR_WUAU/nosotros/anexo_historias`) | 51 | `apps/web/public/assets/pictures/historias/` (WebP, 1600 px) |
| Anexos de catálogo (`anexo_catalogo`) | 14 | `apps/web/public/assets/pictures/catalogo/` |
| Distribuidores (`anexo_contactenos`) | 1 | `apps/web/public/assets/pictures/contacto/` |
