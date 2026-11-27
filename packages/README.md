# Paquetes compartidos

Código reutilizable entre el backend, el sitio, la tienda y los portales. Todos los
paquetes con JavaScript declaran `"type": "module"` y exponen su entrada por `main`/`exports`.

| Paquete | Entrada | Contenido |
| --- | --- | --- |
| `@mrwuau/shared` | `shared/src/index.js` | Catálogo, precios, roles/permisos, formato y validación |
| `@mrwuau/ui_compartida` | `ui_compartida/src/index.js` | Primitivos HTML (KPI, tarjeta, tabla, alerta) y layout de portal |
| `@mrwuau/pdf_templates` | `pdf_templates/src/index.js` | Ticket imprimible |
| `@mrwuau/emails` | `emails/src/index.js` | Correo de pedido |
| `@mrwuau/i18n` | `i18n/src/index.js` | Textos es-EC y `t()` |
| `@mrwuau/utils` | `utils/src/index.js` | Dinero, slug, teléfono, fechas |
| `@mrwuau/sdk-js` | `sdk-js/src/index.js` | Cliente HTTP del API |
| `@mrwuau/cli` | `cli/src/index.js` | CLI: `health`, `menu`, `seguimiento`, `portal` |
| `@mrwuau/types` | `types/src/index.js` | Tipos JSDoc de entidades |
| `@mrwuau/tools` | `tools/src/index.js` | Paginado, orden, agrupado, suma, CSV y fechas |
| `@mrwuau/config` | `config/` | Configuración de ESLint y Prettier |
| `@mrwuau/assets` | `assets/` | Logo, favicon, manifest y robots |

## Uso

```js
import { calcularResumen, CATALOGO } from "../packages/shared/src/index.js";
import { paginado, csv } from "../packages/tools/src/index.js";
```

Los paquetes no tienen build: son ESM nativo y se importan por ruta relativa o por el
nombre del workspace (`@mrwuau/shared`). La suite `test/unit/paquetes.test.mjs` verifica
que todas las entradas resuelven y exportan su API.
