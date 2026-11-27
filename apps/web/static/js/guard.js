// Guard de sesion para paginas privadas (apps/web/static/js/guard.js).
// Uso: <script src="/static/js/guard.js" data-rol="admin"></script>
(function () {
  'use strict';
  var script = document.currentScript;
  var rol = (script && script.getAttribute('data-rol')) || 'admin';
  var storage = rol === 'staff' ? window.localStorage : window.sessionStorage;
  var refresh = null;
  try { refresh = storage.getItem('ww_' + rol + '_refresh'); } catch (e) {}
  if (!refresh) {
    var destino = rol === 'staff' ? '/mobile/' : '/login.html';
    window.location.replace(destino + '?next=' + encodeURIComponent(location.pathname + location.search));
  }
})();
