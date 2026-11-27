(function () {
  'use strict';
  var form = document.getElementById('loginForm');
  var err = document.getElementById('error');
  var rol = 'admin';
  var claveLabel = document.getElementById('claveLabel');
  var clave = document.getElementById('clave');

  function setRol(nuevo) {
    rol = nuevo;
    claveLabel.textContent = rol === 'staff' ? 'PIN' : 'Contrasena';
    clave.autocomplete = rol === 'staff' ? 'one-time-code' : 'current-password';
    document.querySelectorAll('[data-rol]').forEach(function (b) {
      b.classList.toggle('btn-primary', b.dataset.rol === rol);
      b.classList.toggle('btn-outline', b.dataset.rol !== rol);
    });
  }
  document.querySelectorAll('[data-rol]').forEach(function (b) {
    b.addEventListener('click', function () { setRol(b.dataset.rol); });
  });
  setRol('admin');

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    err.textContent = '';
    var nombre = form.nombre.value.trim();
    var claveValor = clave.value;
    var cuerpo = rol === 'staff' ? { nombre: nombre, pin: claveValor } : { usuario: nombre, password: claveValor };
    var boton = form.querySelector('button[type=submit]');
    boton.disabled = true;

    fetch('/api/auth/' + rol, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo)
    }).then(function (res) {
      return res.json().then(function (d) { return { ok: res.ok, d: d }; });
    }).then(function (r) {
      if (!r.ok) throw new Error((r.d && (r.d.error || r.d.mensaje)) || 'Credenciales invalidas.');
      var storage = rol === 'staff' ? window.localStorage : window.sessionStorage;
      storage.setItem('ww_' + rol + '_user', JSON.stringify(r.d.usuario || {}));
      var next = new URLSearchParams(location.search).get('next');
      location.replace(next || (rol === 'staff' ? '/mobile/' : '/panel/'));
    }).catch(function (e) {
      err.textContent = e.message || 'No se pudo iniciar sesion.';
      boton.disabled = false;
    });
  });
})();
