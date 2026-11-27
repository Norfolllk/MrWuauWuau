# API - referencia

El contrato canónico está en [`openapi.yaml`](openapi.yaml), heredado de `MrWuauWuau`.
Documenta el flujo de la tienda (`/api/v1/tienda/*`): menú, pedidos, pagos,
comprobantes, tracking y POS.

## Superficies implementadas

| Prefijo | Envelope | Auth |
| --- | --- | --- |
| `/api/v1/tienda/*` | `{ data }` | pública; admin con `x-admin-token` |
| `/api/v1/health` | plano | pública |
| `/api/public/*` | plano | pública |
| `/api/auth/*` | plano | pública (rate limit) |
| `/api/admin/*` | plano | Bearer admin |
| `/api/staff/*` | plano | Bearer staff |

Verificado por `backend/test/api.test.js`.
