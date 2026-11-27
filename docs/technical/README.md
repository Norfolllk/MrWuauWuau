# Notas técnicas

## Decisiones rápidas

- **Sin bundler**: cada `.js` se carga por `<script>`; el shell de portales usa globals.
- **Doble cálculo de precios**: servidor (autoridad) y `packages/shared` (previsualización).
- **Persistencia**: `store.js` decide JSON o PostgreSQL; los controladores no la conocen.
- **Errores**: `{ error: { code, message, request_id } }` en API v1; plano en admin/public.

## Trampas conocidas

- `platform/site/assets/js/config.js` debe tener `API_BASE=""` para mismo origen.
- Las rutas de `panel/` y `mobile/` apuntan a `../public/site/assets/...`.
- El panel espera objetos **planos**; la tienda espera `{ data }`.

## Rendimiento

- Las 20 imágenes del sitio son WebP (~20-110 KB).
- `apps/web/public/site/index.html` es grande (~3 MB) por las imágenes embebidas del hero;
  considerar extraerlas a `/assets/img` en una iteración futura.
