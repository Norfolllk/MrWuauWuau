// Base común de las apps internas (Admin y Staff): sesión, llamadas a la API con renovación automática, utilidades de interfaz.
(function () {
  'use strict';
  var cfg = window.WW_CONFIG || {};
  var base = String(cfg.API_BASE || '').replace(/\/+$/, '');

  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + Number(n || 0).toFixed(2); };
  var hhmm = function (iso) { return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  var fechaHora = function (iso) { return new Date(iso).toLocaleString('es-EC', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function toast(texto, tipo) {
    var d = document.createElement('div'); d.className = 'toast' + (tipo === 'error' ? ' error' : ''); d.textContent = texto; d.setAttribute('role', 'status');
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, tipo === 'error' ? 4500 : 2200);
  }
  function openModal(html) {
    closeModal();
    var m = document.createElement('div'); m.className = 'modal'; m.id = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="card">' + html + '</div>';
    m.addEventListener('mousedown', function (e) { if (e.target === m) closeModal(); });
    document.body.appendChild(m);
    var f = m.querySelector('input,select,textarea,button'); if (f) f.focus();
    return m;
  }
  function closeModal() { var m = $('#modal'); if (m) m.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  // Mensaje claro para cualquier error de la API (el servidor ya responde en español).
  var CAMPOS = { nombre: 'nombre', telefono: 'teléfono', direccion: 'dirección', items: 'productos', precio: 'precio', monto: 'monto', concepto: 'concepto', pin: 'PIN', codigo: 'código', porcentaje: 'porcentaje', texto: 'texto', lugar: 'lugar', fecha: 'fecha', hora_ini: 'hora de inicio', hora_fin: 'hora de fin', descripcion: 'descripción', pregunta: 'pregunta', respuesta: 'respuesta', unidad: 'unidad', id: 'identificador' };
  function msgError(e) {
    if (!e) return 'Algo salió mal.';
    if (e.network) return 'Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
    if (e.status === 429 && !e.detalle) return 'Demasiados intentos. Espera un momento.';
    if (e.code === 'validacion' && Array.isArray(e.detalle)) {
      var c = e.detalle.map(function (d) { var k = String(d.campo).split('.').pop(); return CAMPOS[k] || k; });
      return 'Revisa estos datos: ' + c.filter(function (x, i) { return c.indexOf(x) === i; }).join(', ') + '.';
    }
    if (typeof e.detalle === 'string' && e.detalle) return e.detalle;
    if (e.status >= 500) return 'Problema en el servidor. Inténtalo de nuevo en unos minutos.';
    return 'No se pudo completar la acción.';
  }

  function http(method, path, body, token) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
    var headers = {}; if (body !== undefined) headers['Content-Type'] = 'application/json'; if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(base + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin', signal: ctl.signal })
      .then(function (res) {
        return res.text().then(function (txt) {
          var data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
          if (!res.ok) { var err = new Error('http_' + res.status); err.status = res.status; err.code = data && data.error; err.detalle = data && data.detalle; throw err; }
          return data;
        });
      }, function () { var err = new Error('network'); err.network = true; throw err; })
      .finally(function () { clearTimeout(t); });
  }

  // kind: 'admin' | 'staff'. storage: localStorage (Staff, celular) o sessionStorage (Admin, escritorio).
  function createSession(kind, storage) {
    var KEY = 'ww_' + kind + '_refresh', USER = 'ww_' + kind + '_user';
    var access = null, enCurso = null;
    var store = { get: function (k) { try { return storage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { storage.setItem(k, v); } catch (e) {} }, del: function (k) { try { storage.removeItem(k); } catch (e) {} } };
    function limpiar() { access = null; store.del(KEY); store.del(USER); }

    // Una sola renovación a la vez: si varias llamadas fallan juntas con 401 comparten la misma renovación
    // (renovar dos veces con el mismo token se interpretaría como robo y cerraría la sesión).
    function renovar() {
      if (enCurso) return enCurso;
      // El refresh vive en una cookie HttpOnly; no se guarda en JS.
      enCurso = http('POST', '/api/auth/refrescar', {}).then(function (d) { access = d.access; return true; },
        function (e) {
          // Solo un 401/403 significa "sesi�n inv�lida o vencida". Una ca�da de red o un error temporal
          // del servidor (5xx, 429...) NO deben sacar al usuario: se conserva la sesi�n y se reintenta luego.
          if (e.status === 401 || e.status === 403) { limpiar(); return false; }
          throw e;
        })
        .finally(function () { enCurso = null; });
      return enCurso;
    }
    function api(method, path, body) {
      var url = '/api/' + kind + path;
      function intento() { return http(method, url, body, access); }
      var inicio = access ? Promise.resolve(true) : renovar();
      return inicio.then(function (ok) {
        if (!ok) { var e = new Error('sin_sesion'); e.status = 401; e.code = 'sin_sesion'; throw e; }
        return intento().catch(function (e) {
          if (e.status === 401 && !e.network) return renovar().then(function (ok2) { if (!ok2) throw e; return intento(); });
          throw e;
        });
      });
    }
    return {
      tieneSesion: function () { return Boolean(access || store.get(USER)); },
      usuario: function () { try { return JSON.parse(store.get(USER) || 'null'); } catch (e) { return null; } },
      login: function (cred) {
        return http('POST', '/api/auth/' + kind, cred).then(function (d) { access = d.access; store.set(USER, JSON.stringify(d.usuario)); return d.usuario; });
      },
      api: api,
      salir: function () { limpiar(); http('POST', '/api/auth/salir', {}).catch(function () {}); }
    };
  }

  window.WWPortal = { esc: esc, money: money, hhmm: hhmm, fechaHora: fechaHora, $: $, toast: toast, openModal: openModal, closeModal: closeModal, msgError: msgError, createSession: createSession };
})();
