// Sidebar compartido del panel (apps/web/static/js/sidebar.js).
// Construye la navegacion del panel de administracion a partir de una lista de modulos.
(function () {
  'use strict';

  var MODULOS = [
    { grupo: 'Operacion', items: [
      { id: 'resumen', label: 'Resumen del dia', href: '/panel/#resumen' },
      { id: 'pedidos', label: 'Pedidos', href: '/panel/#pedidos' },
      { id: 'agenda', label: 'Agenda del stand', href: '/panel/#agenda' },
      { id: 'incidencias', label: 'Incidencias', href: '/panel/#incidencias' }
    ]},
    { grupo: 'Comercial', items: [
      { id: 'catalogo', label: 'Catalogo', href: '/panel/#catalogo' },
      { id: 'promos', label: 'Promociones', href: '/panel/#promos' },
      { id: 'clientes', label: 'Clientes', href: '/panel/#clientes' },
      { id: 'satisfaccion', label: 'Satisfaccion', href: '/panel/#satisfaccion' }
    ]},
    { grupo: 'Abastecimiento', items: [
      { id: 'inventario', label: 'Inventario', href: '/panel/#inventario' },
      { id: 'proveedores', label: 'Proveedores', href: '/panel/#proveedores' }
    ]},
    { grupo: 'Finanzas', items: [
      { id: 'caja', label: 'Caja y finanzas', href: '/panel/#caja' },
      { id: 'reportes', label: 'Reportes', href: '/panel/#reportes' }
    ]},
    { grupo: 'Sistema', items: [
      { id: 'integraciones', label: 'Integraciones', href: '/panel/#integraciones' },
      { id: 'config', label: 'Configuracion', href: '/panel/#config' }
    ]}
  ];

  function render(contenedor) {
    if (!contenedor) return;
    contenedor.innerHTML = MODULOS.map(function (g) {
      return '<div class="side-title">' + g.grupo + '</div>' +
        g.items.map(function (i) {
          return '<a class="side-link" data-mod="' + i.id + '" href="' + i.href + '">' + i.label + '</a>';
        }).join('');
    }).join('');
  }

  window.WWSidebar = { modulos: MODULOS, render: render };
})();
