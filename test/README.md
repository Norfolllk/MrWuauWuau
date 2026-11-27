# test/

| Carpeta | Contenido |
| --- | --- |
| `unit/` | Pruebas unitarias de la raiz (packages/shared) |
| `smoke/` | `api-smoke.mjs`: health, menu, login y pedido |
| `e2e/portales/` | `smoke-portales.mjs`: 9 portales + paginas + API |
| `security/` | `cabeceras.mjs`: cabeceras y proteccion del panel |
| `integration/`, `visual/`, `load/`, `fixtures/`, `mocks/` | Reservados |

Comandos:

```bash
npm run test:unit        # backend/test
npm run test:portales    # test/e2e/portales/smoke-portales.mjs
node test/smoke/api-smoke.mjs
node test/security/cabeceras.mjs
```
