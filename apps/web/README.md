# apps/web

Frontend multipagina (HTML5 + CSS3 + ES Modules, sin bundler).

| Ruta | Contenido |
| --- | --- |
| `/site/` | Sitio publico (tema cinematografico) |
| `/tienda/` | Tienda: catalogo, personalizador de picor, carrito, seguimiento, POS |
| `/portales/` | 9 portales por rol |
| `/panel/` | Panel de administracion |
| `/mobile/` | Staff PWA |
| `/static/` | CSS y JS compartidos |

El API se consume en el mismo origen (`/api/...`). En desarrollo lo sirve `backend/src/server.js`.
