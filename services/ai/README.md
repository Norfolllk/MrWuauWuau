# Servicio de IA

Servicio Node sin dependencias (`node:http`) con tres capacidades:

| Metodo | Ruta | Entrada | Salida |
| --- | --- | --- | --- |
| GET | `/health` | - | estado |
| POST | `/prediccion` | `{ serie: number[], dias }` | media movil + proyeccion |
| POST | `/recomendacion` | `{ productos, historial, limite }` | productos sugeridos |
| POST | `/procesamiento` | `{ texto }` | conteo de tokens |

Se activa con `npm run ai` desde la raiz (puerto 8000). El backend lo consume via `AI_SERVICE_URL`.

## Modulos previstos

- `prediccion_demanda/` - forecasting sobre ventas historicas.
- `recomendacion/` - afinidad por categoria y favoritos.
- `procesamiento/` - normalizacion de texto y catalogos.
- `prompts/` - plantillas de prompt para asistentes.
