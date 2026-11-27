# ADR 001 - Stack sin framework

- **Estado**: aceptado
- **Fecha**: 2026-11-23

## Contexto

El negocio necesita un sitio público, una tienda con checkout y un back-office
con portales por rol. El equipo no quiere bundler ni framework.

## Decisión

- HTML5 + CSS3 + JavaScript (ES Modules) en el frontend.
- Backend Node.js **CommonJS** con Express.
- PostgreSQL puro (sin ORM).
- Persistencia JSON opcional (`USE_MEMORY=true`) para desarrollo y demo.

## Consecuencias

- Positivas: despliegue sencillo (Vercel/Render), cero build, fácil lectura.
- Negativas: sin SSR; duplicación manual de componentes entre páginas.
- Mitigación: `packages/ui_compartida` y `packages/shared`.
