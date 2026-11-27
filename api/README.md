# api/

Vercel Functions.

| Archivo | Rol |
| --- | --- |
| `proxy.js` | Reenvia `/api/v1/*`. Con `BACKEND_URL` reenvia a Render; sin el, ejecuta el backend local. |
| `health.js` | Health check rapido del API. |

`vercel.json` incluye `backend/**` y `packages/**` en el bundle de la funcion.
