# @mrwuau/ui_compartida

Componentes y estilos compartidos entre el sitio, la tienda y los portales.

| Ruta | Contenido |
| --- | --- |
| `src/primitivos/` | `kpi`, `tarjeta`, `tabla`, `alerta` (funciones puras que devuelven HTML) |
| `src/layout/portal.js` | Layout del portal por rol |
| `src/navegacion/`, `src/feedback/`, `src/graficos/`, `src/datos/` | Reservados para componentes de cada area |
| `estilos/portal.css` | Tema `tema-suave` de los portales |
| `partials/`, `templates/` | Fragmentos HTML base |

Sin dependencias ni bundler: se importa directo por `import`/`<script>`.
