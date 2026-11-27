# Documentación técnica

El código es la fuente de verdad. Este índice ordena dónde mirar.

- **Arranque**: `npm install && npm run dev`.
- **API**: `docs/api-specs/openapi.yaml`.
- **Dominio**: `backend/src/modules/*` (una carpeta por dominio).
- **Datos**: `database/schema.sql` y `database/migrations/`.
- **Frontend**: `apps/web/public/{site,tienda,portales}` y `apps/web/panel`.

## Convenciones

- CommonJS en `backend/`; ESM en `packages/shared`, `packages/*/src` y `services/ai`.
- Sin dependencias en el frontend (solo `fetch` y DOM).
- Los precios siempre se recalculan en el servidor.
- La persistencia se abstrae en `backend/src/db/store.js`.
