# ADR 003 - Persistencia JSON y PostgreSQL

- **Estado**: aceptado
- **Fecha**: 2026-11-23

## Contexto

Se necesita arrancar sin base de datos para demos y CI, pero producción requiere PostgreSQL.

## Decisión

`backend/src/db/store.js` es la única puerta de persistencia:

- `USE_MEMORY=true` → JSON en `backend/.data/store.json`.
- `USE_MEMORY=false` → `backend/src/db/pool.js` + `database/schema.sql`.

## Consecuencias

- CI y smoke corren sin servicios externos.
- Los repositorios (`backend/services/src/repositories`) permiten migrar a SQL sin tocar los controladores.
