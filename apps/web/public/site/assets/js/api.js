// Cliente mínimo de la API pública de Mr. WuauWuau.
(function () {
  'use strict';
  var cfg = window.WW_CONFIG || {};
  var base = String(cfg.API_BASE || '').replace(/\/+$/, '');
  var TIMEOUT_MS = 12000;

  function request(method, path, body) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, TIMEOUT_MS);
    return fetch(base + '/api/public' + path, {
      method: method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      signal: ctl.signal
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { /* respuesta no JSON (p. ej. error del proxy) */ }
        if (!res.ok) {
          var err = new Error('http_' + res.status);
          err.status = res.status;
          err.code = data && data.error;
          err.detalle = data && data.detalle;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error('network');
      err.network = true;                       // sin conexión, API caída o tiempo agotado
      throw err;
    }).finally(function () { clearTimeout(timer); });
  }

  var CAMPOS = { nombre: 'nombre', telefono: 'teléfono', direccion: 'dirección', items: 'productos',
                 fecha_solicitada: 'fecha', cupon: 'cupón', tipo_entrega: 'tipo de entrega', puesto: 'puesto', mensaje: 'mensaje', notas: 'notas' };

  // Mensaje claro en español para cualquier error de la API.
  function mensajeError(e) {
    if (!e) return 'Algo salió mal. Inténtalo de nuevo.';
    if (e.network) return 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo de nuevo.';
    if (e.status === 429) return 'Demasiados intentos seguidos. Espera un minuto e inténtalo otra vez.';
    if (e.code === 'producto_no_disponible') return 'Alguno de los productos ya no está disponible. Actualizamos la lista: revisa tu pedido.';
    if (e.code === 'cupon_invalido') return 'Ese cupón no existe o no está activo.';
    if (e.code === 'telefono_invalido') return 'El teléfono no es válido. Ejemplo: 0991234567.';
    if (e.code === 'validacion' && Array.isArray(e.detalle)) {
      var campos = e.detalle.map(function (d) { var k = String(d.campo).split('.')[0]; return CAMPOS[k] || k; });
      var unicos = campos.filter(function (c, i) { return campos.indexOf(c) === i; });
      return 'Revisa estos datos: ' + unicos.join(', ') + '.';
    }
    if (e.status >= 500) return 'Tuvimos un problema de nuestro lado. Inténtalo en unos minutos o escríbenos por WhatsApp.';
    return 'No pudimos completar la acción. Inténtalo de nuevo.';
  }

  window.WW = {
    get: function (p) { return request('GET', p); },
    post: function (p, b) { return request('POST', p, b === undefined ? {} : b); },
    mensajeError: mensajeError,
    whatsapp: String(cfg.WHATSAPP || '593985363375').replace(/\D/g, '')
  };
})();
