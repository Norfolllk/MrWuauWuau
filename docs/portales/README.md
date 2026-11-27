# Portales por rol

Nueve portales de solo lectura conectados a la misma API y base de datos.

| # | Rol | Acento | Modulos |
| --- | --- | --- | --- |
| 01 | `titular` | #FFC93C | resumen, pedidos, caja, reportes, clientes, personal |
| 02 | `operaciones` | #3EE8C6 | resumen, pedidos, agenda, inventario, personal |
| 03 | `calidad` | #8AB872 | resumen, calidad, pedidos, proveedores |
| 04 | `marketing` | #F2870F | resumen, marketing, contenido, clientes |
| 05 | `produccion` | #FF9F3D | resumen, produccion, inventario, pedidos |
| 06 | `proveedor` | #C47A3C | resumen, catalogo, inventario, calidad |
| 07 | `afiliado` | #8CC43C | resumen, catalogo, pedidos, caja |
| 08 | `colaborador` | #4ADE80 | resumen, agenda, pedidos, personal |
| 09 | `cliente` | #3B82F6 | resumen, catalogo, pedidos, marketing |

## Contrato

- `GET /api/public/portal/:rol` → `{ rol, label, accent, kpis, resumen, modulos }`
- `GET /api/public/portal/:rol/:modulo` → `{ modulo, titulo, kpis, items | tarjetas }`
- Un módulo fuera del rol devuelve `403`.

## Frontend

- `apps/web/public/portales/index.html` — hub.
- `portal-<rol>.html` — configura `window.ROL_CONFIG` y carga el shell.
- `portal-shell.js` — sidebar, KPIs y render del módulo activo.
- `portal-api-bridge.js` — mapea módulo → endpoint.
- `portal-tools.js` — utilidades (`esc`, `money`, `get`).
- `tema-suave.css` — tema.

Cada portal se extiende añadiendo el módulo en `ROL_CONFIG` y en el
`switch` de `backend/src/api_gateway/src/controllers/portal.controller.js`.
