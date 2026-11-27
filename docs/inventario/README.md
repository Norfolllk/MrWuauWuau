# Inventario y activos

## Catálogo

11 productos / 3 combos definidos en `packages/shared/data/catalogos/menu.json`.
Mapeo respecto al seed original en `MrWuauWuau/platform/CATALOGO-MAPEO.md`.

## Insumos

| Insumo | Unidad | Mínimo |
| --- | --- | --- |
| Mango, sandía, piña, fresa, uva | kg | 4-8 |
| Gomitas Grissly | funda | 10 |
| Chamoy casero | litro | 4 |
| Tajín limón | frasco | 6 |
| Vasos 16oz | ciento | 4 |
| Charolas | unidad | 25 |
| Empaques | ciento | 5 |

## Activos de marca

| Anexo | Cantidad | Formato | Ubicación |
| --- | --- | --- | --- |
| Imágenes de marca originales | 35 | PNG/JPG | `apps/web/public/assets/pictures/` |
| WebP del sitio | 20 | WebP | `apps/web/public/site/assets/img/` |
| Historias de clientes | 51 | WebP (1600 px, q80) | `apps/web/public/assets/pictures/historias/` |
| Anexos de catálogo | 14 | WebP (1400 px, q86) | `apps/web/public/assets/pictures/catalogo/` |
| Distribuidores | 1 | WebP | `apps/web/public/assets/pictures/contacto/` |

La galería pública muestra las historias desde `apps/web/public/site/assets/data/historias.json`
con carga diferida (`loading="lazy"`).

## Optimización aplicada (2026-11-23)

- Script reproducible: `python scripts/optimizar-imagenes.py [--borrar] [--solo historias]`.
- Resultado: **47,82 MB → 4,41 MB (−90,8 %)** en historias + catálogo + contacto.
- Reporte por archivo: [`optimizacion-imagenes.json`](optimizacion-imagenes.json).
- Logos con texto (`Title01`, `Titlespecial`, `TITULO_GOMICHELADA`) se guardaron en
  WebP **lossless** para no difuminar bordes.
- Las 52 fotos originales de historias quedaron en 51 WebP (49.jpg y 49.png eran la misma foto).

## Reglas

- Los precios viven en el menú, nunca en el HTML.
- `gomitas-colastina` está inactivo hasta confirmación del cliente.
- Recalcular stock mínimo en la revisión mensual.
