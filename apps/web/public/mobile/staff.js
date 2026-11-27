// App de Staff (celular): pedidos del día, entregar y cobrar, insumos, incidencias y turno.
(function () {
  'use strict';
  var P = window.WWPortal, esc = P.esc, money = P.money, $ = P.$;
  var sesion = P.createSession('staff', window.localStorage);   // en el celular la sesión se conserva hasta pulsar "Salir"
  var ESTADO = { en_preparacion: ['🍳', 'Preparando'], listo: ['✅', 'Listo'] };
  var ENTREGA = { recoger: '🏪 Recoge en stand', domicilio: '🚚 Domicilio', evento: '🎉 Evento' };
  var st = { vista: 'pedidos', cat: 'entregar', pedidos: [], cargando: false, checklist: [], incidencias: [], turno: null, error: null };
  var app = $('#app');

  function chip(e) { var x = ESTADO[e] || ['', e]; return '<span class="chip ' + esc(e) + '">' + x[0] + ' ' + esc(x[1]) + '</span>'; }
  function items(p) { return p.items.map(function (i) { return esc(i.cantidad + ' × ' + i.nombre) + (i.picor ? ' <span class="muted">(' + esc(i.picor) + ')</span>' : ''); }).join('<br>'); }
  function categoria(p) { return p.tipo_entrega === 'recoger' ? 'stand' : (p.estado === 'listo' ? 'entregar' : 'preparar'); }
  function fallo(e) {
    if (e && e.status === 401) { pantallaLogin('Tu sesión terminó. Entra de nuevo.'); return; }
    st.error = P.msgError(e); P.toast(st.error, 'error');
  }

  function pantallaLogin(aviso) {
    app.innerHTML = '<div class="login"><div class="card"><h1>Mr. WuauWuau</h1><p>Entrar como Staff</p>' +
      (aviso ? '<div class="alert error" data-style="margin-top:12px" role="alert">' + esc(aviso) + '</div>' : '') +
      '<form id="f-login" autocomplete="off"><label for="l-n">Tu nombre</label><input id="l-n" name="nombre" autocapitalize="words" required>' +
      '<label for="l-p">PIN (4 dígitos)</label><input id="l-p" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required>' +
      '<button class="btn big" data-style="margin-top:18px" type="submit">Entrar</button></form></div></div>';
    $('#f-login').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var b = ev.target.querySelector('button'); b.disabled = true;
      sesion.login({ nombre: ev.target.nombre.value.trim(), pin: ev.target.pin.value }).then(function () { iniciar(); }, function (e) {
        b.disabled = false; ev.target.pin.value = '';
        var msg = e.status === 401 ? 'Nombre o PIN incorrectos.' : P.msgError(e);
        var box = app.querySelector('.alert'); if (box) box.remove();
        ev.target.insertAdjacentHTML('beforebegin', '<div class="alert error" data-style="margin-top:12px" role="alert">' + esc(msg) + '</div>');
      });
    });
  }

  function cargar(vista) {
    var rutas = { pedidos: '/pedidos-hoy', insumos: '/checklist', inc: '/incidencias', turno: '/turno' };
    st.cargando = true;
    return sesion.api('GET', rutas[vista]).then(function (d) {
      st.error = null;
      if (vista === 'pedidos') st.pedidos = d.pedidos; else if (vista === 'insumos') st.checklist = d.items;
      else if (vista === 'inc') st.incidencias = d.incidencias; else st.turno = d;
    }).catch(fallo).finally(function () { st.cargando = false; if (st.vista === vista && $('.head')) pintar(); });
  }

  function vistaPedidos() {
    var ps = st.pedidos, cuenta = { entregar: 0, stand: 0, preparar: 0 };
    ps.forEach(function (p) { cuenta[categoria(p)]++; });
    var lista = ps.filter(function (p) { return categoria(p) === st.cat; });
    var tabs = [['entregar', '🚚 Entregar'], ['stand', '🏪 Stand'], ['preparar', '🍳 Preparar']].map(function (t) {
      return '<button class="' + (st.cat === t[0] ? 'on' : '') + '" data-act="cat" data-v="' + t[0] + '">' + t[1] + ' ' + cuenta[t[0]] + '</button>';
    }).join('');
    var cards = lista.map(function (p) {
      var maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.direccion || '');
      return '<div class="card pedido"><div class="row between">' + chip(p.estado) + '<strong data-style="font-family:\'Baloo 2\'">' + esc(p.id) + '</strong></div>' +
        '<h3>' + esc(p.cliente_nombre) + '</h3><p>' + items(p) + '</p>' +
        '<p>' + (ENTREGA[p.tipo_entrega] || '') + (p.direccion ? ' · 📍 ' + esc(p.direccion) : '') + ' · 🕑 ' + P.hhmm(p.fecha_solicitada) + '</p>' +
        (p.atrasado ? '<p class="atraso">⚠ Pedido atrasado (de un día anterior)</p>' : '') +
        (p.notas ? '<p data-style="color:var(--yellow)">📝 ' + esc(p.notas) + '</p>' : '') +
        '<p>' + (p.pagado ? '💵 Ya pagado (' + esc(p.metodo_pago) + ')' : '💰 Por cobrar: <strong data-style="color:var(--yellow)">' + money(p.total) + '</strong>') + '</p>' +
        (p.estado === 'listo'
          ? '<div class="acts"><a class="btn ghost sm" href="tel:' + esc(p.cliente_tel) + '">📞 Llamar</a>' +
            (p.direccion ? '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + maps + '">🗺 Mapa</a>' : '<span></span>') + '</div>' +
            '<button class="btn big" data-act="entregar" data-v="' + esc(p.id) + '">✔ Confirmar entrega</button>'
          : '<p data-style="margin-top:8px">⏳ En preparación: podrás entregarlo cuando esté listo.</p>') + '</div>';
    }).join('');
    return '<div class="tabs">' + tabs + '</div>' + (cards || '<div class="empty">Nada pendiente aquí 🎉</div>');
  }
  function vistaInsumos() {
    return '<h2>Insumos de hoy</h2><p data-style="margin-bottom:6px">Marca lo que ya cargaste para el stand.</p>' +
      (st.checklist.length ? st.checklist.map(function (c) {
        return '<label class="check ' + (c.listo ? 'done' : '') + '"><input type="checkbox" data-act="chk" data-v="' + esc(c.item_id) + '" ' + (c.listo ? 'checked' : '') + '><span>' + esc(c.nombre) + ' — ' + esc(c.cantidad_texto) + '</span></label>';
      }).join('') : '<div class="empty">El Admin aún no armó el checklist de hoy.</div>');
  }
  function vistaInc() {
    return '<h2>Incidencias</h2><button class="btn big" data-style="margin:10px 0 14px" data-act="nuevaInc">⚠️ Reportar incidencia</button>' +
      (st.incidencias.length ? st.incidencias.map(function (i) {
        return '<div class="card pedido"><div class="row between"><span class="chip ' + (i.estado === 'abierta' ? 'nuevo' : 'ok') + '">' + (i.estado === 'abierta' ? 'Abierta' : 'Resuelta') + '</span><span class="muted">' + P.fechaHora(i.creado_en) + '</span></div>' +
          '<p data-style="margin-top:8px;color:var(--text)">' + esc(i.descripcion) + '</p>' + (i.pedido_id ? '<p>Pedido ' + esc(i.pedido_id) + '</p>' : '') + '</div>';
      }).join('') : '<div class="empty">No has reportado incidencias.</div>');
  }
  function vistaTurno() {
    var t = st.turno; if (!t) return '<div class="spin">Cargando…</div>';
    return '<h2>Mi turno</h2>' +
      '<div class="card pedido"><h3>📍 Stand de hoy</h3>' + (t.stand_hoy.length ? t.stand_hoy.map(function (s) { return '<p data-style="color:var(--text)">' + esc(s.lugar) + ' · ' + esc(s.desde) + ' a ' + esc(s.hasta) + '</p>'; }).join('') : '<p>No hay stand cargado hoy.</p>') + '</div>' +
      '<div class="card pedido kpi"><h3>💵 Efectivo cobrado por ti hoy</h3><div class="n" data-style="color:var(--tealL)">' + money(t.efectivo_cobrado) + '</div></div>' +
      '<div class="card pedido kpi"><h3>📦 Entregas realizadas</h3><div class="n">' + t.entregas + '</div></div>' +
      (t.cerrado ? '<p data-style="text-align:center;color:var(--tealL);font-weight:700">✔ Turno cerrado. Si necesitas entregar algo más, pide al Admin que lo reabra.</p>'
                 : '<button class="btn big" data-act="cerrarTurno">Cerrar turno</button>');
  }

  function hayDatos() { return { pedidos: true, insumos: true, inc: true, turno: !!st.turno }[st.vista]; }
  function pintar() {
    var cuerpo = { pedidos: vistaPedidos, insumos: vistaInsumos, inc: vistaInc, turno: vistaTurno }[st.vista]();
    var u = sesion.usuario() || { nombre: '' };
    app.innerHTML = (navigator.onLine ? '' : '<div class="offline">Sin conexión: los datos pueden estar desactualizados</div>') +
      '<div class="head"><div><h1>Hola, ' + esc(u.nombre) + ' 👋</h1><p>' + new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'short' }) + '</p></div>' +
      '<div class="row"><button class="btn ghost sm" data-act="refrescar" aria-label="Actualizar">↻</button><button class="btn ghost sm" data-act="salir">Salir</button></div></div>' +
      '<main class="body">' + (st.error ? '<div class="alert error" role="alert" data-style="margin-bottom:12px">' + esc(st.error) + '</div>' : '') + (st.cargando && !hayDatos() ? '<div class="spin">Cargando…</div>' : cuerpo) + '</main>' +
      '<nav class="nav">' + [['pedidos', '🗒️ Pedidos'], ['insumos', '🧃 Insumos'], ['inc', '⚠️ Incid.'], ['turno', '🕑 Turno']].map(function (t) {
        return '<button class="' + (st.vista === t[0] ? 'on' : '') + '" data-act="vista" data-v="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</nav>';
  }

  function confirmarEntrega(id) {
    var p = st.pedidos.find(function (x) { return x.id === id; }); if (!p) return;
    var opciones = p.pagado ? '<label><input type="radio" name="cobro" value="ya_pagado" checked> Ya estaba pagado</label>'
      : '<label><input type="radio" name="cobro" value="efectivo" checked> Cobré en efectivo</label><label><input type="radio" name="cobro" value="transferencia"> Pagó por transferencia</label><label><input type="radio" name="cobro" value="no"> Aún no cobro</label>';
    P.openModal('<h2>¿Entregaste ' + esc(id) + '?</h2><p>' + esc(p.cliente_nombre) + (p.pagado ? '' : ' · Cobro: <strong data-style="color:var(--yellow)">' + money(p.total) + '</strong>') + '</p>' +
      '<div class="radio">' + opciones + '</div><div id="m-err"></div>' +
      '<div class="row between" data-style="margin-top:18px"><button class="btn ghost" data-act="cerrarModal">Cancelar</button><button class="btn" data-act="okEntrega" data-v="' + esc(id) + '">✔ Sí, entregado</button></div>');
  }
  function okEntrega(id, btn) {
    var r = document.querySelector('#modal input[name=cobro]:checked'); if (!r) return;
    btn.disabled = true;
    sesion.api('POST', '/pedidos/' + encodeURIComponent(id) + '/entregar', { cobro: r.value }).then(function () {
      P.closeModal(); P.toast('Entrega confirmada ✔'); return cargar('pedidos');
    }).catch(function (e) {
      btn.disabled = false;
      if (e.status === 401) { P.closeModal(); return fallo(e); }
      var box = $('#m-err'); if (box) box.innerHTML = '<div class="alert error" data-style="margin-top:12px" role="alert">' + esc(P.msgError(e)) + '</div>';
      if (e.status === 409) cargar('pedidos');
    });
  }
  function nuevaInc() {
    P.openModal('<h2>Reportar incidencia</h2><label for="i-p">Pedido (opcional)</label><select id="i-p"><option value="">— ninguno —</option>' +
      st.pedidos.map(function (p) { return '<option>' + esc(p.id) + '</option>'; }).join('') + '</select>' +
      '<label for="i-d">¿Qué pasó?</label><textarea id="i-d" rows="3" maxlength="300" placeholder="Cliente no contesta, producto dañado…"></textarea><div id="m-err"></div>' +
      '<div class="row between" data-style="margin-top:18px"><button class="btn ghost" data-act="cerrarModal">Cancelar</button><button class="btn" data-act="okInc">Enviar</button></div>');
  }
  function okInc(btn) {
    var d = $('#i-d').value.trim(), pid = $('#i-p').value;
    if (d.length < 5) { $('#m-err').innerHTML = '<div class="alert error" data-style="margin-top:12px">Describe lo ocurrido (mínimo 5 letras).</div>'; return; }
    btn.disabled = true;
    sesion.api('POST', '/incidencias', pid ? { pedido_id: pid, descripcion: d } : { descripcion: d }).then(function () {
      P.closeModal(); P.toast('Incidencia enviada'); return cargar('inc');
    }).catch(function (e) { btn.disabled = false; $('#m-err').innerHTML = '<div class="alert error" data-style="margin-top:12px">' + esc(P.msgError(e)) + '</div>'; });
  }
  function cerrarTurno() {
    var t = st.turno;
    P.openModal('<h2>¿Cerrar tu turno?</h2><p>Efectivo cobrado: <strong data-style="color:var(--yellow)">' + money(t.efectivo_cobrado) + '</strong> · ' + t.entregas + ' entrega(s).</p><p>Después no podrás confirmar más entregas hasta que el Admin lo reabra.</p><div id="m-err"></div>' +
      '<div class="row between" data-style="margin-top:18px"><button class="btn ghost" data-act="cerrarModal">Cancelar</button><button class="btn" data-act="okCerrar">Cerrar turno</button></div>');
  }

  app.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]'); if (!t) return; var a = t.dataset.act, v = t.dataset.v;
    if (a === 'chk') return;
    if (a === 'vista') { st.vista = v; st.error = null; pintar(); cargar(v); }
    else if (a === 'cat') { st.cat = v; pintar(); }
    else if (a === 'refrescar') cargar(st.vista);
    else if (a === 'salir') { sesion.salir(); pantallaLogin(); }
    else if (a === 'entregar') confirmarEntrega(v);
    else if (a === 'nuevaInc') nuevaInc();
    else if (a === 'cerrarTurno') cerrarTurno();
  });
  app.addEventListener('change', function (ev) {
    var t = ev.target; if (!t.dataset || t.dataset.act !== 'chk') return;
    var anterior = !t.checked;
    sesion.api('PUT', '/checklist/' + encodeURIComponent(t.dataset.v), { listo: t.checked }).then(function () { return cargar('insumos'); })
      .catch(function (e) { t.checked = anterior; fallo(e); });
  });
  document.addEventListener('click', function (ev) {   // el cuadro emergente vive en <body>, fuera de #app
    var t = ev.target.closest('#modal [data-act]'); if (!t) return; var a = t.dataset.act;
    if (a === 'cerrarModal') P.closeModal();
    else if (a === 'okEntrega') okEntrega(t.dataset.v, t);
    else if (a === 'okInc') okInc(t);
    else if (a === 'okCerrar') {
      t.disabled = true;
      sesion.api('POST', '/turno/cerrar').then(function () { P.closeModal(); P.toast('Turno cerrado ✔'); return cargar('turno'); })
        .catch(function (e) { t.disabled = false; var box = $('#m-err'); if (e.status === 401) { P.closeModal(); return fallo(e); } if (box) box.innerHTML = '<div class="alert error" data-style="margin-top:12px">' + esc(P.msgError(e)) + '</div>'; if (e.status === 409) cargar('turno'); });
    }
  });

  function iniciar() { st.vista = 'pedidos'; st.cat = 'entregar'; pintar(); cargar('pedidos'); }
  setInterval(function () { if (sesion.tieneSesion() && st.vista === 'pedidos' && !document.hidden && !$('#modal') && navigator.onLine) cargar('pedidos'); }, 30000);
  window.addEventListener('online', function () { if (sesion.tieneSesion() && $('.head')) { pintar(); cargar(st.vista); } });
  window.addEventListener('offline', function () { if (sesion.tieneSesion() && $('.head')) pintar(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && sesion.tieneSesion() && $('.head') && !$('#modal')) cargar(st.vista); });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (sesion.tieneSesion()) iniciar(); else pantallaLogin();
})();
