// App del Administrador (escritorio): los 17 módulos conectados a la API.
(function () {
  'use strict';
  const P = window.WWPortal, { esc, money, fechaHora, hhmm, $ } = P;
  const sesion = P.createSession('admin', window.sessionStorage);   // en el escritorio la sesión se cierra al cerrar la pestaña
  const app = $('#app');
  const api = (m, p, b) => sesion.api(m, p, b);

  const ESTADOS = { nuevo: ['🆕', 'Nuevo'], en_preparacion: ['🍳', 'Preparando'], listo: ['✅', 'Listo'], entregado: ['📦', 'Entregado'], cancelado: ['✖', 'Cancelado'] };
  const SIGUIENTE = { nuevo: ['en_preparacion', 'Aceptar'], en_preparacion: ['listo', 'Listo'], listo: ['entregado', 'Entregado'] };
  const ENTREGA = { recoger: '🏪 Recoge en stand', domicilio: '🚚 Domicilio', evento: '🎉 Evento' };
  const CANAL = { whatsapp: '💬 WhatsApp', sitio_web: '🌐 Sitio web', stand: '🏪 Stand', cliente: '🙋 Portal cliente' };
  const POST_ESTADOS = { nueva: ['🆕', 'Nueva'], revisada: ['👀', 'Revisada'], contactada: ['📞', 'Contactada'], descartada: ['✖', 'Descartada'] };
  const POST_SIG = { nueva: [['revisada', 'Marcar revisada'], ['descartada', 'Descartar']], revisada: [['contactada', 'Contactada'], ['descartada', 'Descartar']], contactada: [['descartada', 'Descartar']], descartada: [] };
  const NAV = [
    ['Operación', [['resumen', '📊', 'Resumen del día'], ['pedidos', '🧾', 'Pedidos'], ['agenda', '📍', 'Agenda del stand'], ['incidencias', '⚠️', 'Incidencias']]],
    ['Comercial', [['catalogo', '🍬', 'Catálogo'], ['promos', '🏷️', 'Promociones'], ['clientes', '👤', 'Clientes'], ['satisfaccion', '⭐', 'Satisfacción']]],
    ['Abastecimiento', [['inventario', '📦', 'Inventario'], ['proveedores', '🤝', 'Proveedores']]],
    ['Finanzas', [['caja', '💰', 'Caja y finanzas'], ['reportes', '📈', 'Reportes']]],
    ['Sitio y personas', [['contenido', '✍️', 'Contenido del sitio'], ['postulaciones', '📨', 'Postulaciones'], ['equipo', '🧑‍🍳', 'Equipo']]],
    ['Sistema', [['integraciones', '🔌', 'Integraciones'], ['actividad', '🕘', 'Historial de actividad'], ['config', '⚙️', 'Configuración']]],
  ];
  const hoy = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const qs = (o) => { const p = Object.entries(o).filter(([, v]) => v != null && v !== ''); return p.length ? '?' + p.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') : ''; };
  const chip = (e) => `<span class="chip ${esc(e)}">${(ESTADOS[e] || ['', e])[0]} ${esc((ESTADOS[e] || ['', e])[1])}</span>`;
  const itemsTxt = (o) => o.items.map(i => esc(i.cantidad + ' × ' + i.nombre)).join(', ');
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  const st = { page: 'resumen', d: {}, tab: { pedidos: 'nuevo', incidencias: 'abierta', postulaciones: 'nueva', contenido: 'testimonios' }, q: '', detalle: null, cargando: false, error: null, rango: { desde: hoy(), hasta: hoy() }, actFiltro: '' };

  // ---------- plantillas pequeñas ----------
  const titulo = (t, extra, sub) => `<div class="top"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row wrap">${extra || ''}</div></div>`;
  const vacio = (t) => `<div class="empty">${t}</div>`;
  const kpi = (l, n, color) => `<div class="card kpi"><p>${l}</p><div class="n" ${color ? `data-style="color:${color}"` : ''}>${n}</div></div>`;
  const barras = (lista, etiqueta, valor, fmt) => {
    const max = Math.max(1, ...lista.map(valor));
    return lista.length ? lista.map(x => `<div data-style="margin:12px 0"><div class="row between"><span>${esc(etiqueta(x))}</span><b>${fmt ? fmt(valor(x)) : valor(x)}</b></div><div class="bar"><i data-style="width:${valor(x) / max * 100}%"></i></div></div>`).join('') : vacio('Sin datos en este rango.');
  };

  function campoHtml(c) {
    const id = 'f-' + c.id, v = c.valor == null ? '' : c.valor, req = c.req ? 'required' : '';
    if (c.tipo === 'checkbox') return `<label data-style="text-transform:none;letter-spacing:0;display:flex;gap:10px;align-items:center;font-size:14px;color:var(--text)"><input type="checkbox" id="${id}" name="${c.id}" data-style="width:20px;height:20px" ${v ? 'checked' : ''}> ${esc(c.label)}</label>`;
    let inp;
    if (c.tipo === 'textarea') inp = `<textarea id="${id}" name="${c.id}" rows="3" ${c.max ? `maxlength="${c.max}"` : ''} ${req}>${esc(v)}</textarea>`;
    else if (c.tipo === 'select') inp = `<select id="${id}" name="${c.id}">${c.opciones.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    else inp = `<input id="${id}" name="${c.id}" type="${c.tipo || 'text'}" value="${esc(v)}" ${c.ph ? `placeholder="${esc(c.ph)}"` : ''} ${c.step ? `step="${c.step}"` : ''} ${c.min != null ? `min="${c.min}"` : ''} ${c.max ? `maxlength="${c.max}"` : ''} ${c.inputmode ? `inputmode="${c.inputmode}"` : ''} ${req}>`;
    return `<label for="${id}">${esc(c.label)}</label>${inp}`;
  }
  // Cuadro con formulario: valida con los atributos del navegador, muestra el error del servidor dentro del cuadro.
  function formulario(tit, campos, boton, enviar, nota) {
    const m = P.openModal(`<h2>${esc(tit)}</h2>${nota ? `<p>${nota}</p>` : ''}<form id="m-form">${campos.map(campoHtml).join('')}<div id="m-err"></div>
      <div class="row between" data-style="margin-top:18px"><button type="button" class="btn ghost" data-m="cancelar">Cancelar</button><button type="submit" class="btn">${esc(boton)}</button></div></form>`);
    m.querySelector('[data-m=cancelar]').addEventListener('click', P.closeModal);
    m.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const vals = {};
      campos.forEach(c => { const el = ev.target.querySelector(`[name="${c.id}"]`); vals[c.id] = c.tipo === 'checkbox' ? el.checked : el.value; });
      const b = ev.target.querySelector('button[type=submit]'); b.disabled = true;
      Promise.resolve().then(() => enviar(vals)).then(() => { P.closeModal(); recargar(); }).catch((e) => {
        b.disabled = false;
        if (e && e.status === 401) { P.closeModal(); return fallo(e); }
        $('#m-err').innerHTML = `<div class="alert error" data-style="margin-top:12px" role="alert">${esc(e && e.message === 'local' ? e.detalle : P.msgError(e))}</div>`;
      });
    });
    return m;
  }
  function confirmar(tit, texto, boton, accion) {
    const m = P.openModal(`<h2>${esc(tit)}</h2><p>${texto}</p><div id="m-err"></div><div class="row between" data-style="margin-top:18px"><button class="btn ghost" data-m="no">Cancelar</button><button class="btn" data-m="si">${esc(boton)}</button></div>`);
    m.querySelector('[data-m=no]').addEventListener('click', P.closeModal);
    m.querySelector('[data-m=si]').addEventListener('click', (ev) => {
      ev.target.disabled = true;
      Promise.resolve().then(accion).then(() => { P.closeModal(); recargar(); }).catch((e) => {
        ev.target.disabled = false; if (e.status === 401) { P.closeModal(); return fallo(e); }
        $('#m-err').innerHTML = `<div class="alert error" data-style="margin-top:12px">${esc(P.msgError(e))}</div>`;
      });
    });
  }
  const errLocal = (t) => { const e = new Error('local'); e.detalle = t; return e; };
  // Ejecuta una acción de un botón: avisa el resultado y recarga la pantalla.
  function hacer(promesa, ok) {
    return promesa.then((r) => { if (ok) P.toast(ok); recargar(); return r; }).catch(fallo);
  }
  function fallo(e) {
    if (e && e.status === 401) { pantallaLogin('Tu sesión terminó. Entra de nuevo.'); return; }
    P.toast(P.msgError(e), 'error');
  }

  // ---------- login ----------
  function pantallaLogin(aviso) {
    app.innerHTML = `<div class="login"><div class="card"><h1>Mr. WuauWuau</h1><p>Portal del Administrador</p>
      ${aviso ? `<div class="alert error" data-style="margin-top:12px" role="alert">${esc(aviso)}</div>` : ''}
      <form id="f-login"><label for="l-u">Usuario</label><input id="l-u" name="usuario" autocomplete="username" required>
      <label for="l-p">Contraseña</label><input id="l-p" name="password" type="password" autocomplete="current-password" required>
      <button class="btn big" data-style="margin-top:18px" type="submit">Entrar</button></form></div></div>`;
    $('#f-login').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const b = ev.target.querySelector('button'); b.disabled = true;
      sesion.login({ usuario: ev.target.usuario.value.trim(), password: ev.target.password.value }).then(() => iniciar(), (e) => {
        b.disabled = false; ev.target.password.value = '';
        const msg = e.status === 401 ? 'Usuario o contraseña incorrectos.' : P.msgError(e);
        const box = app.querySelector('.alert'); if (box) box.remove();
        ev.target.insertAdjacentHTML('beforebegin', `<div class="alert error" data-style="margin-top:12px" role="alert">${esc(msg)}</div>`);
      });
    });
  }

  // ---------- carga de datos por pantalla ----------
  const CARGAS = {
    resumen: () => api('GET', '/resumen').then(r => { st.d.resumen = r; }),
    pedidos: () => Promise.all([
      api('GET', '/pedidos' + qs({ estado: st.tab.pedidos === 'todos' ? '' : st.tab.pedidos, q: st.q })), api('GET', '/resumen')
    ]).then(([p, r]) => { st.d.pedidos = p.pedidos; st.d.resumen = r; }),
    agenda: () => api('GET', '/agenda').then(r => { st.d.agenda = r.agenda; }),
    incidencias: () => api('GET', '/incidencias' + qs({ estado: st.tab.incidencias === 'todas' ? '' : st.tab.incidencias })).then(r => { st.d.incidencias = r.incidencias; }),
    catalogo: () => api('GET', '/productos').then(r => { st.d.productos = r.productos; }),
    promos: () => api('GET', '/cupones').then(r => { st.d.cupones = r.cupones; }),
    clientes: () => api('GET', '/clientes' + qs({ q: st.q })).then(r => { st.d.clientes = r.clientes; }),
    satisfaccion: () => api('GET', '/calificaciones').then(r => { st.d.cal = r; }),
    inventario: () => Promise.all([api('GET', '/inventario'), api('GET', '/checklist')]).then(([i, c]) => { st.d.inventario = i.items; st.d.checklist = c; }),
    proveedores: () => api('GET', '/proveedores').then(r => { st.d.proveedores = r.proveedores; }),
    caja: () => api('GET', '/caja' + qs(st.rango)).then(r => { st.d.caja = r; }),
    reportes: () => api('GET', '/reportes' + qs(st.rango)).then(r => { st.d.reportes = r; }),
    contenido: () => Promise.all([api('GET', '/testimonios'), api('GET', '/faqs')]).then(([t, f]) => { st.d.testimonios = t.testimonios; st.d.faqs = f.faqs; }),
    postulaciones: () => api('GET', '/postulaciones' + qs({ estado: st.tab.postulaciones })).then(r => { st.d.postulaciones = r.postulaciones; }),
    equipo: () => Promise.all([api('GET', '/usuarios'), api('GET', '/turnos')]).then(([u, t]) => { st.d.usuarios = u.usuarios; st.d.turnos = t; }),
    actividad: () => api('GET', '/actividad' + qs({ limite: 100, portal: st.actFiltro })).then(r => { st.d.actividad = r.actividad; }),
    config: () => api('GET', '/config').then(r => { st.d.config = r; }),
    integraciones: () => api('GET', '/integraciones').then(r => { st.d.integraciones = r; }),
  };
  function recargar() { return st.detalle ? abrirPedido(st.detalle, true) : cargar(st.page); }
  function cargar(page) {
    st.cargando = true; st.error = null;
    return CARGAS[page]().catch((e) => { if (e.status === 401) fallo(e); else st.error = P.msgError(e); })
      .finally(() => { st.cargando = false; if (st.page === page && !st.detalle && $('.main')) pintar(); });
  }
  function abrirPedido(id, silencioso) {
    st.detalle = id;
    return api('GET', '/pedidos/' + encodeURIComponent(id)).then(d => { st.d.detalle = d; st.error = null; }, (e) => { if (e.status === 401) fallo(e); else { st.error = P.msgError(e); st.detalle = null; } })
      .finally(() => { if ($('.main')) pintar(); });
  }

  // =====================================================================
  // PANTALLAS
  // =====================================================================
  function pgResumen() {
    const r = st.d.resumen, p = r.pedidos, c = r.caja_hoy;
    const k = (e, color) => `<div class="card kpi" data-style="cursor:pointer" data-act="irPedidos" data-v="${e}"><p>${ESTADOS[e][0]} ${ESTADOS[e][1]}</p><div class="n" data-style="color:${color}">${p[e]}</div></div>`;
    return titulo('Resumen del día', '<button class="btn" data-act="nuevoPedido">+ Nuevo pedido</button><a class="btn ghost" href="pos/">Abrir POS</a>', new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })) +
      `<div class="grid4">${k('nuevo', 'var(--s-nuevo)')}${k('en_preparacion', 'var(--s-prep)')}${k('listo', 'var(--tealL)')}${kpi('📦 Entregados hoy', p.entregados_hoy, 'var(--s-ent)')}</div>
      <div class="grid3" data-style="margin-top:14px">
        <div class="card"><h3>💰 Caja de hoy</h3><div class="item-line"><span>Ingresos</span><b data-style="color:var(--tealL)">${money(c.ingresos)}</b></div><div class="item-line"><span>Gastos</span><b data-style="color:var(--s-prep)">${money(c.gastos)}</b></div><div class="item-line"><span>Balance</span><b data-style="color:var(--yellow)">${money(c.balance)}</b></div></div>
        <div class="card"><h3>⚠️ Stock bajo</h3>${r.stock_bajo.length ? r.stock_bajo.map(i => `<div class="item-line"><span>${esc(i.nombre)}</span><span>${i.stock_actual} / mín. ${i.stock_minimo} ${esc(i.unidad)}</span></div>`).join('') : '<p>Todo en orden ✔</p>'}</div>
        <div class="card"><h3>📍 Stand de hoy</h3>${r.stand_hoy.length ? r.stand_hoy.map(s => `<p data-style="color:var(--text)">${esc(s.lugar)}<br>${esc(s.desde)} a ${esc(s.hasta)}</p>`).join('') : '<p>No hay ubicación cargada para hoy.</p>'}</div>
      </div>
      <div class="card" data-style="margin-top:14px"><h3>Próximas entregas</h3>${r.proximas_entregas.length ? r.proximas_entregas.map(o => `<div class="fila" data-style="cursor:pointer" data-act="abrirDesde" data-v="${esc(o.id)}"><span><b>${fechaHora(o.fecha_solicitada)}</b> · ${esc(o.id)} · ${esc(o.cliente_nombre)}</span><span>${ENTREGA[o.tipo_entrega]} ${chip(o.estado)}</span></div>`).join('') : vacio('Sin entregas pendientes 🎉')}</div>`;
  }

  function pgPedidos() {
    const cnt = (st.d.resumen && st.d.resumen.pedidos) || {};
    const tabs = [['nuevo', '🆕 Nuevos', cnt.nuevo], ['en_preparacion', '🍳 Preparando', cnt.en_preparacion], ['listo', '✅ Listos', cnt.listo], ['entregado', '📦 Entregados'], ['cancelado', '✖ Cancelados'], ['todos', 'Todos']];
    const t = st.tab.pedidos;
    const filas = st.d.pedidos.map(o => {
      const n = SIGUIENTE[o.estado];
      return `<div class="order" data-act="abrir" data-v="${esc(o.id)}"><b data-style="font-family:'Baloo 2'">${esc(o.id)}</b><span>${chip(o.estado)}</span>
        <div><div>${esc(o.cliente_nombre)} · ${itemsTxt(o)}</div><p>${ENTREGA[o.tipo_entrega]} · ${fechaHora(o.fecha_solicitada)} · ${CANAL[o.canal] || ''}${o.pagado ? ' · 💵 pagado' : ''}</p></div>
        <b>${money(o.total)}</b>${n ? `<button class="btn sm" data-act="avanzar" data-v="${esc(o.id)}" data-s="${o.estado}">${n[1]} ▸</button>` : '<span></span>'}</div>`;
    }).join('');
    return titulo('Pedidos', '<button class="btn" data-act="nuevoPedido">+ Nuevo pedido manual</button>') +
      `<div class="tabs">${tabs.map(([k, l, n]) => `<button class="${t === k && !st.q ? 'on' : ''}" data-act="tab" data-g="pedidos" data-v="${k}">${l}${n != null ? ' ' + n : ''}</button>`).join('')}</div>
      <input id="busq" data-q="1" placeholder="🔎 Buscar por código, teléfono o nombre (busca en todos los pedidos)…" value="${esc(st.q)}" data-style="margin-bottom:14px">
      <div class="card" data-style="padding:0">${filas || vacio('No hay pedidos en esta vista.')}</div>${st.d.pedidos.length >= 200 ? '<p class="muted" data-style="margin-top:8px">Se muestran los primeros 200; usa el buscador para encontrar uno específico.</p>' : ''}`;
  }

  function pgDetalle() {
    const o = st.d.detalle; if (!o) return vacio('Cargando…');
    const n = SIGUIENTE[o.estado], puedeCancelar = ['nuevo', 'en_preparacion'].includes(o.estado);
    return `<div class="top"><div class="row"><button class="btn ghost sm" data-act="volver">← Volver</button><h1>${esc(o.id)}</h1></div>${chip(o.estado)}</div>
      <div class="grid2">
        <div class="card"><div class="row between"><div><h3>${esc(o.cliente_nombre)}</h3><p>📞 <a href="tel:${esc(o.cliente_tel)}">${esc(o.cliente_tel)}</a> · ${CANAL[o.canal] || ''}</p></div><b data-style="font-family:'Baloo 2';font-size:1.6rem;color:var(--yellow)">${money(o.total)}</b></div>
          ${o.notas ? `<p data-style="margin-top:8px;color:var(--yellow)">📝 ${esc(o.notas)}</p>` : ''}
          <div data-style="margin:14px 0">${o.items.map(i => `<div class="item-line"><span>${esc(i.nombre)} ×${i.cantidad} <span class="muted">· picor ${esc(i.picor || '—')}</span></span><span>${money(i.precio_unitario * i.cantidad)}</span></div>`).join('')}
          ${o.descuento ? `<div class="item-line"><span>Cupón ${esc(o.cupon_codigo)}</span><span>−${money(o.descuento)}</span></div>` : ''}</div>
          <p>${ENTREGA[o.tipo_entrega]}${o.direccion ? ' · ' + esc(o.direccion) : ''}<br>🕑 ${fechaHora(o.fecha_solicitada)}</p>
          ${o.calificacion ? `<p data-style="margin-top:10px"><span class="stars">${stars(o.calificacion.estrellas)}</span> ${o.calificacion.comentario ? '“' + esc(o.calificacion.comentario) + '”' : ''}</p>` : ''}</div>
        <div class="card"><h3>Pago</h3>
          <div class="fila"><span>${o.pagado ? `<span class="chip ok">💵 Pagado · ${esc(o.metodo_pago)}</span>` : '<span class="chip nuevo">Pendiente de cobro</span>'}</span>
            ${o.estado === 'cancelado' ? '' : o.pagado ? `<button class="btn ghost sm" data-act="despagar" data-v="${esc(o.id)}">Desmarcar pago</button>` : `<button class="btn sm" data-act="pagar" data-v="${esc(o.id)}">Marcar pagado</button>`}</div>
          <p data-style="font-size:12px">El pago es independiente del estado: un pedido puede entregarse y cobrarse después.</p>
          <div class="row between" data-style="margin:16px 0">${puedeCancelar ? `<button class="btn ghost" data-act="cancelar" data-v="${esc(o.id)}">✖ Cancelar pedido</button>` : '<span></span>'}${n ? `<button class="btn" data-act="avanzar" data-v="${esc(o.id)}" data-s="${o.estado}">${n[1]} ▸</button>` : ''}</div>
          <h3>Historial</h3>${o.historial.map(h => `<div class="item-line"><span>${chip(h.estado)}</span><span class="muted">${esc(h.cambiado_por)} · ${fechaHora(h.cambiado_en)}</span></div>`).join('')}</div>
      </div>`;
  }

  async function nuevoPedido() {
    let prods;
    try { prods = (await api('GET', '/productos')).productos.filter(p => p.activo); } catch (e) { return fallo(e); }
    if (!prods.length) return P.toast('No hay productos activos en el catálogo.', 'error');
    const opt = prods.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} — ${money(p.precio)}</option>`).join('');
    const fila = () => `<div class="row lin" data-style="margin-top:8px"><select class="lp">${opt}</select><input class="lc" type="number" min="1" max="99" value="1" data-style="width:84px" aria-label="Cantidad"><button type="button" class="btn ghost sm" data-m="quitar" aria-label="Quitar">✕</button></div>`;
    const m = P.openModal(`<h2>Nuevo pedido manual</h2><form id="m-form"><label>Productos</label><div id="m-lineas">${fila()}</div>
      <button type="button" class="btn ghost sm" data-style="margin-top:8px" data-m="mas">+ Producto</button>
      <label for="n-nombre">Cliente</label><input id="n-nombre" required maxlength="80">
      <label for="n-tel">Teléfono</label><input id="n-tel" type="tel" required maxlength="20" placeholder="0991234567">
      <div class="grid2"><div><label for="n-canal">Canal</label><select id="n-canal"><option value="whatsapp">WhatsApp</option><option value="stand">Stand</option></select></div>
      <div><label for="n-ent">Entrega</label><select id="n-ent"><option value="recoger">Recoger en stand</option><option value="domicilio">Domicilio</option><option value="evento">Evento</option></select></div></div>
      <label for="n-dir">Dirección (domicilio o evento)</label><input id="n-dir" maxlength="200">
      <div class="grid2"><div><label for="n-picor">Picor</label><select id="n-picor"><option>suave</option><option selected>medio</option><option>picante</option><option>extra</option></select></div>
      <div><label for="n-cup">Cupón</label><input id="n-cup" maxlength="30" data-style="text-transform:uppercase"></div></div>
      <label for="n-notas">Notas</label><input id="n-notas" maxlength="500">
      <label data-style="text-transform:none;letter-spacing:0;display:flex;gap:10px;align-items:center;font-size:14px;color:var(--text)"><input type="checkbox" id="n-pag" data-style="width:20px;height:20px"> Ya está cobrado</label>
      <select id="n-met" class="hidden" data-style="margin-top:8px"><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option></select>
      <div id="m-err"></div><div class="row between" data-style="margin-top:18px"><button type="button" class="btn ghost" data-m="cancelar">Cancelar</button><button type="submit" class="btn">Crear pedido</button></div></form>`);
    const lineas = m.querySelector('#m-lineas');
    m.querySelector('[data-m=cancelar]').addEventListener('click', P.closeModal);
    m.querySelector('[data-m=mas]').addEventListener('click', () => lineas.insertAdjacentHTML('beforeend', fila()));
    lineas.addEventListener('click', (ev) => { if (ev.target.dataset.m === 'quitar' && lineas.children.length > 1) ev.target.closest('.lin').remove(); });
    m.querySelector('#n-pag').addEventListener('change', (ev) => m.querySelector('#n-met').classList.toggle('hidden', !ev.target.checked));
    m.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const juntos = {};
      lineas.querySelectorAll('.lin').forEach(l => { const id = l.querySelector('.lp').value, c = parseInt(l.querySelector('.lc').value, 10) || 0; juntos[id] = (juntos[id] || 0) + c; });
      const picor = m.querySelector('#n-picor').value;
      const items = Object.entries(juntos).filter(([, c]) => c > 0).map(([producto_id, cantidad]) => ({ producto_id, cantidad: Math.min(99, cantidad), picor }));
      const ent = m.querySelector('#n-ent').value, dir = m.querySelector('#n-dir').value.trim();
      const err = (t) => { m.querySelector('#m-err').innerHTML = `<div class="alert error" data-style="margin-top:12px" role="alert">${esc(t)}</div>`; };
      if (!items.length) return err('Agrega al menos un producto con cantidad.');
      if (ent !== 'recoger' && !dir) return err('La dirección es obligatoria para domicilio o evento.');
      const body = { nombre: m.querySelector('#n-nombre').value.trim(), telefono: m.querySelector('#n-tel').value.trim(), canal: m.querySelector('#n-canal').value, tipo_entrega: ent, items };
      if (dir) body.direccion = dir;
      if (m.querySelector('#n-notas').value.trim()) body.notas = m.querySelector('#n-notas').value.trim();
      if (m.querySelector('#n-cup').value.trim()) body.cupon = m.querySelector('#n-cup').value.trim();
      if (m.querySelector('#n-pag').checked) { body.pagado = true; body.metodo_pago = m.querySelector('#n-met').value; }
      const b = ev.target.querySelector('button[type=submit]'); b.disabled = true;
      api('POST', '/pedidos', body).then((r) => { P.closeModal(); P.toast(`Pedido ${r.id} creado · ${money(r.total)}`); st.page = 'pedidos'; st.tab.pedidos = 'nuevo'; st.detalle = null; st.q = ''; pintar(); cargar('pedidos'); })
        .catch((e) => { b.disabled = false; if (e.status === 401) { P.closeModal(); return fallo(e); } err(P.msgError(e)); });
    });
  }

  function pgAgenda() {
    const cl = { programado: 'nuevo', en_curso: 'listo', finalizado: 'entregado' };
    return titulo('Agenda del stand', '<button class="btn" data-act="nuevaAgenda">+ Agregar ubicación</button>', 'Se publica en el sitio como "Stand de hoy". Se muestran desde hoy en adelante.') +
      `<div class="card">${st.d.agenda.length ? st.d.agenda.map(a => `<div class="fila"><span><b>${esc(a.fecha)}</b> · ${esc(a.hora_ini)} a ${esc(a.hora_fin)}<br><span class="muted">📍 ${esc(a.lugar)}</span></span><span class="row"><span class="chip ${cl[a.estado]}">${esc(a.estado.replace('_', ' '))}</span><button class="btn ghost sm" data-act="delAgenda" data-v="${esc(a.id)}">Quitar</button></span></div>`).join('') : vacio('No hay ubicaciones cargadas.')}</div>`;
  }
  function nuevaAgenda() {
    formulario('Ubicación del stand', [
      { id: 'fecha', label: 'Fecha', tipo: 'date', valor: hoy(), req: true }, { id: 'hora_ini', label: 'Desde', tipo: 'time', valor: '10:00', req: true },
      { id: 'hora_fin', label: 'Hasta', tipo: 'time', valor: '19:00', req: true }, { id: 'lugar', label: 'Lugar', ph: 'Parque La Carolina, junto a la fuente', req: true, max: 120 }], 'Guardar',
      (v) => api('POST', '/agenda', v));
  }

  function pgIncidencias() {
    const t = st.tab.incidencias;
    return titulo('Incidencias', '', 'Las reporta el Staff durante la operación.') +
      `<div class="tabs">${[['abierta', 'Abiertas'], ['resuelta', 'Resueltas'], ['todas', 'Todas']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="tab" data-g="incidencias" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="card">${st.d.incidencias.length ? st.d.incidencias.map(i => `<div class="fila"><span><span class="chip ${i.estado === 'abierta' ? 'nuevo' : 'ok'}">${i.estado === 'abierta' ? 'Abierta' : 'Resuelta'}</span> ${esc(i.descripcion)}<br><span class="muted">${i.pedido_id ? `Pedido <a href="#" data-act="abrirDesde" data-v="${esc(i.pedido_id)}" data-style="color:var(--yellow)">${esc(i.pedido_id)}</a> · ` : ''}por ${esc(i.reportado_por)} · ${fechaHora(i.creado_en)}</span></span>${i.estado === 'abierta' ? `<button class="btn sm" data-act="resolver" data-v="${esc(i.id)}">Resolver</button>` : ''}</div>`).join('') : vacio('No hay incidencias en esta vista.')}</div>`;
  }

  function pgCatalogo() {
    const fila = (p) => `<div class="fila"><span>${esc(p.emoji || '')} <b>${esc(p.nombre)}</b><br><span class="muted">${esc(p.descripcion || '')}</span></span><span class="row"><b>${money(p.precio)}</b><span class="chip ${p.activo ? 'ok' : 'off'}">${p.activo ? 'Activo' : 'Inactivo'}</span><button class="btn ghost sm" data-act="editarProd" data-v="${esc(p.id)}">Editar</button><button class="btn ghost sm" data-act="toggleProd" data-v="${esc(p.id)}">${p.activo ? 'Desactivar' : 'Activar'}</button></span></div>`;
    const grupo = (t) => st.d.productos.filter(p => p.tipo === t).map(fila).join('') || vacio('Sin productos.');
    return titulo('Catálogo', '<button class="btn" data-act="nuevoProd">+ Nuevo producto</button>', 'Lo que se vende en el sitio. Cambiar un precio <b>no</b> altera los pedidos ya hechos.') +
      `<div class="card"><h3>Combos</h3>${grupo('combo')}</div><div class="card" data-style="margin-top:14px"><h3>Productos individuales</h3>${grupo('individual')}</div>`;
  }
  const camposProd = (p) => [
    { id: 'nombre', label: 'Nombre', valor: p.nombre, req: true, max: 80 }, { id: 'descripcion', label: 'Descripción', tipo: 'textarea', valor: p.descripcion, max: 300 },
    { id: 'precio', label: 'Precio (USD)', tipo: 'number', step: '0.01', min: 0, valor: p.precio, req: true }, { id: 'emoji', label: 'Emoji', valor: p.emoji, max: 8 },
    { id: 'orden', label: 'Orden en el catálogo', tipo: 'number', min: 0, valor: p.orden == null ? 0 : p.orden }];
  function editarProd(id) {
    const p = st.d.productos.find(x => x.id === id); if (!p) return;
    formulario('Editar ' + p.nombre, camposProd(p), 'Guardar', (v) => api('PATCH', '/productos/' + encodeURIComponent(id),
      { nombre: v.nombre.trim(), descripcion: v.descripcion.trim(), precio: Number(v.precio), emoji: v.emoji.trim(), orden: parseInt(v.orden, 10) || 0 }));
  }
  function nuevoProd() {
    formulario('Nuevo producto', [{ id: 'id', label: 'Identificador (minúsculas y guiones)', ph: 'fruti-especial', req: true, max: 60 },
      { id: 'tipo', label: 'Tipo', tipo: 'select', opciones: [['individual', 'Individual'], ['combo', 'Combo']], valor: 'individual' }].concat(camposProd({ precio: '', orden: 0 })), 'Crear',
      (v) => api('POST', '/productos', { id: v.id.trim(), tipo: v.tipo, nombre: v.nombre.trim(), descripcion: v.descripcion.trim() || undefined, precio: Number(v.precio), emoji: v.emoji.trim() || undefined, orden: parseInt(v.orden, 10) || 0 }));
  }

  function pgPromos() {
    return titulo('Promociones', '<button class="btn" data-act="nuevoCupon">+ Nuevo cupón</button>', 'Códigos que el cliente escribe al pedir. Solo activo o inactivo.') +
      `<div class="card">${st.d.cupones.length ? st.d.cupones.map(c => `<div class="fila"><span><b>${esc(c.codigo)}</b> · ${c.porcentaje}% de descuento<br><span class="muted">Usado en ${c.usos} pedido(s) (sin contar cancelados)</span></span><span class="row"><span class="chip ${c.activo ? 'ok' : 'off'}">${c.activo ? 'Activo' : 'Inactivo'}</span><button class="btn ghost sm" data-act="toggleCupon" data-v="${esc(c.codigo)}" data-a="${c.activo ? 1 : 0}">${c.activo ? 'Desactivar' : 'Activar'}</button></span></div>`).join('') : vacio('No hay cupones.')}</div>`;
  }

  function pgClientes() {
    return titulo('Clientes', '', 'Se crean solos con cada pedido (la clave es el teléfono). Toca uno para ver su historial y notas.') +
      `<input id="busq" data-q="1" placeholder="🔎 Buscar por nombre o teléfono…" value="${esc(st.q)}" data-style="margin-bottom:14px">
      <div class="card scroll"><table class="t"><tr><th>Cliente</th><th>Teléfono</th><th>Pedidos</th><th>Gastado</th><th>Último</th><th>Notas</th></tr>
      ${st.d.clientes.map(c => `<tr class="click" data-act="verCliente" data-v="${esc(c.telefono)}"><td><b>${esc(c.nombre)}</b></td><td>${esc(c.telefono)}</td><td>${c.pedidos}</td><td>${money(c.gastado)}</td><td>${c.ultimo_pedido ? fechaHora(c.ultimo_pedido) : '—'}</td><td class="muted">${esc((c.notas || '').slice(0, 40))}</td></tr>`).join('')}</table>${st.d.clientes.length ? '' : vacio('Sin clientes todavía.')}</div>`;
  }
  async function verCliente(tel) {
    let c; try { c = await api('GET', '/clientes/' + encodeURIComponent(tel)); } catch (e) { return fallo(e); }
    const hist = `<div data-style="margin:10px 0 4px">${c.historial.length ? c.historial.map(o => `<div class="item-line"><span>${esc(o.id)} ${chip(o.estado)}</span><span>${money(o.total)} · ${fechaHora(o.creado_en)}</span></div>`).join('') : '<p>Sin pedidos.</p>'}</div>`;
    formulario(c.nombre, [{ id: 'nombre', label: 'Nombre', valor: c.nombre, req: true, max: 80 }, { id: 'direccion_habitual', label: 'Dirección habitual', valor: c.direccion_habitual, max: 200 },
      { id: 'notas', label: 'Notas (picor preferido, alergias)', tipo: 'textarea', valor: c.notas, max: 500 }], 'Guardar',
      (v) => api('PATCH', '/clientes/' + encodeURIComponent(tel), { nombre: v.nombre.trim(), direccion_habitual: v.direccion_habitual.trim() || null, notas: v.notas.trim() || null }),
      `📞 ${esc(c.telefono)}${hist}`);
  }

  function pgSatisfaccion() {
    const c = st.d.cal;
    return titulo('Satisfacción', '', 'Calificaciones que dejan los clientes sobre sus pedidos entregados.') +
      `<div class="grid3">${kpi('Promedio', c.total ? c.promedio.toFixed(2) + ' ★' : '—', 'var(--yellow)')}${kpi('Calificaciones', c.total)}${kpi('Entregados por calificar', c.por_calificar, 'var(--s-prep)')}</div>
      <div class="card" data-style="margin-top:14px">${c.calificaciones.length ? c.calificaciones.map(x => `<div class="fila"><span><span class="stars">${stars(x.estrellas)}</span> ${esc(x.cliente_nombre)} · ${esc(x.pedido_id)}<br><span class="muted">${x.comentario ? '“' + esc(x.comentario) + '”' : 'Sin comentario'}</span></span><span class="muted">${fechaHora(x.creado_en)}</span></div>`).join('') : vacio('Aún no hay calificaciones.')}</div>`;
  }

  function pgInventario() {
    const chk = st.d.checklist;
    return titulo('Inventario', '<button class="btn" data-act="nuevoInsumo">+ Nuevo insumo</button>', 'Ajuste manual del stock; la alerta salta cuando el stock baja del mínimo.') +
      `<div class="card">${st.d.inventario.map(i => `<div class="fila"><span><b>${esc(i.nombre)}</b> <span class="muted">· mín. ${i.stock_minimo} ${esc(i.unidad)}</span></span><span class="row"><b data-style="min-width:90px;text-align:right">${i.stock_actual} ${esc(i.unidad)}</b><span class="chip ${i.bajo ? 'bajo' : 'ok'}">${i.bajo ? '⚠ Bajo' : 'OK'}</span><button class="btn ghost sm" data-act="ajuste" data-v="${esc(i.id)}">Ajustar</button><button class="btn ghost sm" data-act="minimo" data-v="${esc(i.id)}">Mínimo</button></span></div>`).join('') || vacio('Sin insumos.')}</div>
      <div class="card" data-style="margin-top:14px"><div class="row between"><h3>🧃 Checklist de insumos de hoy (${esc(chk.fecha)})</h3><button class="btn sm" data-act="editarChecklist">Armar checklist</button></div>
      <p>Lo que Staff debe llevar al stand; lo marcan desde su celular.</p>${chk.items.length ? chk.items.map(i => `<div class="fila"><span>${esc(i.nombre)} — ${esc(i.cantidad_texto)}</span><span class="chip ${i.listo ? 'ok' : 'nuevo'}">${i.listo ? 'Listo' : 'Pendiente'}</span></div>`).join('') : vacio('Aún no hay checklist para hoy.')}</div>`;
  }
  const numero = (t) => { const n = Number(String(t).replace(',', '.')); if (!Number.isFinite(n)) throw errLocal('Escribe un número válido.'); return n; };
  function ajuste(id) {
    const i = st.d.inventario.find(x => x.id === id); if (!i) return;
    formulario('Ajustar ' + i.nombre, [{ id: 'modo', label: 'Qué quieres hacer', tipo: 'select', opciones: [['delta', 'Sumar o restar (usa − para restar)'], ['stock', 'Fijar la cantidad exacta']], valor: 'delta' },
      { id: 'valor', label: 'Cantidad (' + i.unidad + ')', tipo: 'number', step: '0.01', req: true }], 'Guardar',
      (v) => { const n = numero(v.valor); return api('POST', '/inventario/' + encodeURIComponent(id) + '/ajuste', v.modo === 'delta' ? { delta: n } : { stock: n }); },
      `Stock actual: <b>${i.stock_actual} ${esc(i.unidad)}</b>`);
  }
  function minimo(id) {
    const i = st.d.inventario.find(x => x.id === id); if (!i) return;
    formulario('Mínimo de ' + i.nombre, [{ id: 'minimo', label: 'Stock mínimo (' + i.unidad + ')', tipo: 'number', step: '0.01', min: 0, valor: i.stock_minimo, req: true }], 'Guardar',
      (v) => api('PATCH', '/inventario/' + encodeURIComponent(id), { stock_minimo: numero(v.minimo) }));
  }
  function nuevoInsumo() {
    formulario('Nuevo insumo', [{ id: 'id', label: 'Identificador (minúsculas y guiones)', ph: 'tajin', req: true, max: 40 }, { id: 'nombre', label: 'Nombre', req: true, max: 60 },
      { id: 'unidad', label: 'Unidad', ph: 'kg, litros, unid.', req: true, max: 20 }, { id: 'stock_actual', label: 'Stock actual', tipo: 'number', step: '0.01', min: 0, valor: 0 },
      { id: 'stock_minimo', label: 'Stock mínimo', tipo: 'number', step: '0.01', min: 0, valor: 0 }], 'Crear',
      (v) => api('POST', '/inventario', { id: v.id.trim(), nombre: v.nombre.trim(), unidad: v.unidad.trim(), stock_actual: numero(v.stock_actual), stock_minimo: numero(v.stock_minimo) }));
  }
  function editarChecklist() {
    const actual = Object.fromEntries(st.d.checklist.items.map(i => [i.item_id, i.cantidad_texto]));
    const m = P.openModal(`<h2>Checklist de hoy</h2><p>Marca lo que Staff debe llevar y escribe la cantidad (ej. "6 kg").</p><form id="m-form">
      ${st.d.inventario.map(i => `<div class="row" data-style="margin-top:10px"><input type="checkbox" data-id="${esc(i.id)}" data-style="width:22px;height:22px" ${i.id in actual ? 'checked' : ''} aria-label="${esc(i.nombre)}"><span data-style="min-width:110px">${esc(i.nombre)}</span><input type="text" data-c="${esc(i.id)}" maxlength="40" placeholder="cantidad" value="${esc(actual[i.id] || '')}"></div>`).join('')}
      <div id="m-err"></div><div class="row between" data-style="margin-top:18px"><button type="button" class="btn ghost" data-m="cancelar">Cancelar</button><button type="submit" class="btn">Guardar checklist</button></div></form>`);
    m.querySelector('[data-m=cancelar]').addEventListener('click', P.closeModal);
    m.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const items = []; let falta = null;
      m.querySelectorAll('input[type=checkbox][data-id]').forEach(cb => {
        if (!cb.checked) return; const t = m.querySelector(`[data-c="${cb.dataset.id}"]`).value.trim();
        if (!t) falta = cb.dataset.id; items.push({ item_id: cb.dataset.id, cantidad_texto: t });
      });
      if (falta) { m.querySelector('#m-err').innerHTML = '<div class="alert error" data-style="margin-top:12px">Escribe la cantidad de cada insumo marcado.</div>'; return; }
      const b = ev.target.querySelector('button[type=submit]'); b.disabled = true;
      api('PUT', '/checklist', { items }).then(() => { P.closeModal(); P.toast('Checklist guardado'); recargar(); })
        .catch((e) => { b.disabled = false; if (e.status === 401) { P.closeModal(); return fallo(e); } m.querySelector('#m-err').innerHTML = `<div class="alert error" data-style="margin-top:12px">${esc(P.msgError(e))}</div>`; });
    });
  }

  function pgProveedores() {
    return titulo('Proveedores', '<button class="btn" data-act="nuevoProv">+ Agregar</button>', 'Directorio de contactos de compra (no tienen acceso al sistema).') +
      `<div class="card">${st.d.proveedores.length ? st.d.proveedores.map(p => `<div class="fila"><span><b>${esc(p.nombre)}</b> ${p.activo ? '' : '<span class="chip off">Inactivo</span>'}<br><span class="muted">${esc(p.contacto || 'Sin contacto')} · provee: ${esc(p.provee || '—')}</span></span><span class="row"><button class="btn ghost sm" data-act="toggleProv" data-v="${esc(p.id)}" data-a="${p.activo ? 1 : 0}">${p.activo ? 'Desactivar' : 'Activar'}</button><button class="btn ghost sm" data-act="delProv" data-v="${esc(p.id)}">Eliminar</button></span></div>`).join('') : vacio('Aún no hay proveedores cargados.')}</div>`;
  }
  function nuevoProv() {
    formulario('Nuevo proveedor', [{ id: 'nombre', label: 'Nombre', req: true, max: 80 }, { id: 'contacto', label: 'Contacto (nombre y teléfono)', max: 120 }, { id: 'provee', label: 'Qué provee', max: 200 }], 'Guardar',
      (v) => { const b = { nombre: v.nombre.trim() }; if (v.contacto.trim()) b.contacto = v.contacto.trim(); if (v.provee.trim()) b.provee = v.provee.trim(); return api('POST', '/proveedores', b); });
  }

  function selectorRango(extra) {
    return `<div class="card" data-style="margin-bottom:14px"><div class="row wrap"><div><label for="r-desde">Desde</label><input id="r-desde" type="date" value="${esc(st.rango.desde)}"></div><div><label for="r-hasta">Hasta</label><input id="r-hasta" type="date" value="${esc(st.rango.hasta)}"></div><button class="btn" data-style="margin-top:22px" data-act="rango">Ver</button>${extra || ''}</div></div>`;
  }
  function pgCaja() {
    const c = st.d.caja;
    return titulo('Caja y finanzas', '<button class="btn" data-act="gasto">+ Registrar gasto</button>', 'Días según la hora de Quito.') + selectorRango() +
      `<div class="grid3">${kpi('Ingresos', money(c.ingresos), 'var(--tealL)')}${kpi('Gastos', money(c.gastos), 'var(--s-prep)')}${kpi('Balance', money(c.balance), 'var(--yellow)')}</div>
      <div class="card scroll" data-style="margin-top:14px"><table class="t"><tr><th>Fecha</th><th>Concepto</th><th>Registró</th><th class="right">Monto</th></tr>
      ${c.movimientos.map(m => `<tr><td>${fechaHora(m.fecha)}</td><td>${esc(m.concepto)}${m.pedido_id ? ` <a href="#" data-act="abrirDesde" data-v="${esc(m.pedido_id)}" data-style="color:var(--yellow)">${esc(m.pedido_id)}</a>` : ''}</td><td class="muted">${esc(m.creado_por)}</td><td class="right"><b data-style="color:${m.tipo === 'ingreso' ? 'var(--tealL)' : 'var(--s-prep)'}">${m.tipo === 'ingreso' ? '+' : '−'}${money(m.monto)}</b></td></tr>`).join('')}</table>${c.movimientos.length ? '' : vacio('Sin movimientos en este rango.')}</div>`;
  }
  function gasto() {
    formulario('Registrar gasto', [{ id: 'concepto', label: 'Concepto', ph: 'Compra de fruta, gas, empaques…', req: true, max: 120 }, { id: 'monto', label: 'Monto (USD)', tipo: 'number', step: '0.01', min: 0.01, req: true }], 'Guardar',
      (v) => api('POST', '/caja/gastos', { concepto: v.concepto.trim(), monto: numero(v.monto) }));
  }

  function pgReportes() {
    const r = st.d.reportes, canales = { whatsapp: '💬 WhatsApp', sitio_web: '🌐 Sitio web', stand: '🏪 Stand', cliente: '🙋 Portal cliente' };
    return titulo('Reportes', '', 'Por fecha de creación del pedido (hora de Quito). Los cancelados no cuentan.') + selectorRango() +
      `<div class="grid4">${kpi('Pedidos válidos', r.pedidos_validos)}${kpi('Ventas', money(r.ventas), 'var(--tealL)')}${kpi('Ticket promedio', money(r.ticket_promedio), 'var(--yellow)')}${kpi('Cancelados', r.cancelados, 'var(--s-canc)')}</div>
      <div class="grid2" data-style="margin-top:14px"><div class="card"><h3>Unidades por producto</h3>${barras(r.unidades_por_producto, x => x.producto, x => x.unidades)}</div>
      <div class="card"><h3>Ventas por canal</h3>${barras(r.ventas_por_canal, x => canales[x.canal] || x.canal, x => x.total, money)}</div></div>
      <div class="card" data-style="margin-top:14px"><h3>Pedidos por tipo de entrega</h3>${barras(r.pedidos_por_entrega, x => ENTREGA[x.tipo_entrega] || x.tipo_entrega, x => x.pedidos)}</div>`;
  }

  function pgContenido() {
    const t = st.tab.contenido;
    const cuerpo = t === 'testimonios'
      ? `<div data-style="margin-bottom:10px"><button class="btn sm" data-act="nuevoTesti">+ Agregar testimonio</button></div>` + (st.d.testimonios.map(x => `<div class="fila"><span><span class="stars">${stars(x.estrellas)}</span> <b>${esc(x.nombre)}</b><br><span class="muted">“${esc(x.texto)}”</span></span><span class="row"><span class="chip ${x.publicado ? 'ok' : 'off'}">${x.publicado ? 'Publicado' : 'Oculto'}</span><button class="btn ghost sm" data-act="toggleTesti" data-v="${esc(x.id)}" data-a="${x.publicado ? 1 : 0}">${x.publicado ? 'Ocultar' : 'Publicar'}</button><button class="btn ghost sm" data-act="editarTesti" data-v="${esc(x.id)}">Editar</button><button class="btn ghost sm" data-act="delTesti" data-v="${esc(x.id)}">Eliminar</button></span></div>`).join('') || vacio('Sin testimonios.'))
      : `<div data-style="margin-bottom:10px"><button class="btn sm" data-act="nuevaFaq">+ Agregar pregunta</button></div>` + (st.d.faqs.map(x => `<div class="fila"><span><b>${esc(x.pregunta)}</b><br><span class="muted">${esc(x.respuesta)}</span></span><span class="row"><button class="btn ghost sm" data-act="editarFaq" data-v="${esc(x.id)}">Editar</button><button class="btn ghost sm" data-act="delFaq" data-v="${esc(x.id)}">Eliminar</button></span></div>`).join('') || vacio('Sin preguntas.'));
    return titulo('Contenido del sitio', '', 'Lo que se ve en el sitio público. Un testimonio nuevo queda oculto hasta que lo publiques.') +
      `<div class="tabs">${[['testimonios', 'Testimonios'], ['faqs', 'Preguntas frecuentes']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="tab" data-g="contenido" data-v="${k}">${l}</button>`).join('')}</div><div class="card">${cuerpo}</div>`;
  }
  const camposTesti = (x) => [{ id: 'nombre', label: 'Nombre', valor: x.nombre, req: true, max: 60 }, { id: 'texto', label: 'Testimonio', tipo: 'textarea', valor: x.texto, req: true, max: 400 },
    { id: 'estrellas', label: 'Estrellas', tipo: 'select', opciones: [[5, '5'], [4, '4'], [3, '3'], [2, '2'], [1, '1']], valor: x.estrellas || 5 }];
  function nuevoTesti() { formulario('Nuevo testimonio', camposTesti({}).concat([{ id: 'publicado', label: 'Publicar ahora en el sitio', tipo: 'checkbox' }]), 'Guardar', (v) => api('POST', '/testimonios', { nombre: v.nombre.trim(), texto: v.texto.trim(), estrellas: Number(v.estrellas), publicado: v.publicado })); }
  function editarTesti(id) { const x = st.d.testimonios.find(t => t.id === id); if (x) formulario('Editar testimonio', camposTesti(x), 'Guardar', (v) => api('PATCH', '/testimonios/' + id, { nombre: v.nombre.trim(), texto: v.texto.trim(), estrellas: Number(v.estrellas) })); }
  const camposFaq = (x) => [{ id: 'pregunta', label: 'Pregunta', valor: x.pregunta, req: true, max: 200 }, { id: 'respuesta', label: 'Respuesta', tipo: 'textarea', valor: x.respuesta, req: true, max: 600 }, { id: 'orden', label: 'Orden', tipo: 'number', min: 0, valor: x.orden == null ? 0 : x.orden }];
  function nuevaFaq() { formulario('Nueva pregunta', camposFaq({}), 'Guardar', (v) => api('POST', '/faqs', { pregunta: v.pregunta.trim(), respuesta: v.respuesta.trim(), orden: parseInt(v.orden, 10) || 0 })); }
  function editarFaq(id) { const x = st.d.faqs.find(f => f.id === id); if (x) formulario('Editar pregunta', camposFaq(x), 'Guardar', (v) => api('PATCH', '/faqs/' + id, { pregunta: v.pregunta.trim(), respuesta: v.respuesta.trim(), orden: parseInt(v.orden, 10) || 0 })); }

  function pgPostulaciones() {
    const t = st.tab.postulaciones;
    return titulo('Postulaciones', '', 'Llegan desde "Trabaja con nosotros" del sitio.') +
      `<div class="tabs">${Object.entries(POST_ESTADOS).map(([k, v]) => `<button class="${t === k ? 'on' : ''}" data-act="tab" data-g="postulaciones" data-v="${k}">${v[0]} ${v[1]}</button>`).join('')}</div>
      <div class="card">${st.d.postulaciones.length ? st.d.postulaciones.map(p => `<div class="fila"><span><b>${esc(p.nombre)}</b> · ${esc(p.puesto)} · 📞 <a href="tel:${esc(p.telefono)}">${esc(p.telefono)}</a><br><span class="muted">${p.mensaje ? '“' + esc(p.mensaje) + '” · ' : ''}${fechaHora(p.creado_en)}</span></span><span class="row">${POST_SIG[p.estado].map(([e, l]) => `<button class="btn ${e === 'descartada' ? 'ghost ' : ''}sm" data-act="postEstado" data-v="${esc(p.id)}" data-s="${e}">${l}</button>`).join('')}</span></div>`).join('') : vacio('Nada en esta bandeja.')}</div>`;
  }

  function pgEquipo() {
    const us = (st.d.usuarios && st.d.usuarios.usuarios) || [];
    const tu = st.d.turnos || { fecha: '', turnos: [] };
    return titulo('Equipo', '<button class="btn" data-act="nuevoStaff">+ Agregar Staff</button>', 'El Admin se crea solo por el servidor; aquí se gestiona al Staff (PIN de 4 dígitos).') +
      `<div class="card">${us.map(u => `<div class="fila"><span><b>${esc(u.nombre)}</b> <span class="chip ${u.rol === 'admin' ? 'listo' : 'nuevo'}">${esc(u.rol)}</span> ${u.activo ? '' : '<span class="chip off">Inactivo</span>'} ${u.bloqueado ? '<span class="chip cancelado">Bloqueado</span>' : ''}</span>${u.rol === 'staff' ? `<span class="row"><button class="btn ghost sm" data-act="resetPin" data-v="${esc(u.id)}" data-n="${esc(u.nombre)}">Restablecer PIN</button><button class="btn ghost sm" data-act="toggleUser" data-v="${esc(u.id)}" data-a="${u.activo ? 1 : 0}" data-n="${esc(u.nombre)}">${u.activo ? 'Desactivar' : 'Activar'}</button></span>` : ''}</div>`).join('')}</div>
      <div class="card" data-style="margin-top:14px"><h3>🕑 Turnos de hoy (${esc(tu.fecha)})</h3><p>Cuando alguien cierra su turno ya no puede confirmar entregas; solo tú puedes reabrirlo.</p>
      ${tu.turnos.length ? tu.turnos.map(t => `<div class="fila"><span><b>${esc(t.nombre)}</b> · efectivo ${t.efectivo_cobrado == null ? '—' : money(t.efectivo_cobrado)}</span><span class="row">${t.cerrado_en ? `<span class="chip off">Cerrado ${hhmm(t.cerrado_en)}</span><button class="btn ghost sm" data-act="reabrir" data-v="${esc(t.usuario_id)}" data-n="${esc(t.nombre)}">Reabrir</button>` : '<span class="chip ok">Abierto</span>'}</span></div>`).join('') : vacio('Nadie ha cerrado turno hoy.')}</div>`;
  }
  const campoPin = { id: 'pin', label: 'PIN (4 dígitos, no obvio)', tipo: 'password', inputmode: 'numeric', max: 4, req: true };

  function pgActividad() {
    const portales = [['', 'Todos'], ['admin', 'Admin'], ['staff', 'Staff'], ['sitio', 'Sitio'], ['cliente', 'Cliente'], ['sistema', 'Sistema']];
    return titulo('Historial de actividad', `<select id="act-filtro" data-style="width:auto" aria-label="Filtrar por portal">${portales.map(([v, l]) => `<option value="${v}" ${st.actFiltro === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`, 'Las últimas 100 acciones.') +
      `<div class="card">${st.d.actividad.length ? st.d.actividad.map(a => `<div class="fila"><span><b>${esc(a.quien)}</b> <span class="chip off">${esc(a.portal)}</span><br>${esc(a.texto)}</span><span class="muted">${fechaHora(a.fecha)}</span></div>`).join('') : vacio('Sin actividad.')}</div>`;
  }

  function pgConfig() {
    const c = st.d.config, f = (k, l, ayuda) => `<label for="c-${k}">${l}</label><input id="c-${k}" name="${k}" value="${esc(c[k] || '')}" maxlength="80" required>${ayuda ? `<p data-style="font-size:12px">${ayuda}</p>` : ''}`;
    return titulo('Configuración') + `<div class="card" data-style="max-width:560px"><form id="f-config">${f('nombre', 'Nombre del negocio')}${f('tel', 'Teléfono / WhatsApp', 'Se usa en el enlace de WhatsApp que recibe el cliente al pedir.')}${f('ig', 'Instagram')}${f('ciudad', 'Ciudad')}
      ${f('horario', 'Horario de atención', 'Se muestra en la página de Contacto. Si dice "Por confirmar", no se muestra.')}${f('zona_horaria', 'Zona horaria', 'Define qué es "hoy" (por defecto America/Guayaquil, Quito).')}
      <div id="m-err"></div><button class="btn" data-style="margin-top:18px" type="submit">Guardar cambios</button></form></div>`;
  }

  function pgIntegraciones() {
    const r = st.d.integraciones || { integraciones: [], resumen: {} };
    const filas = (r.integraciones || []).map((i) => {
      const ok = i.configurado;
      const color = ok ? 'var(--tealL)' : 'var(--yellow)';
      return `<div class="fila"><div><b>${esc(i.nombre)}</b><p class="muted">${esc(i.descripcion || '')}</p>${i.faltan && i.faltan.length ? `<p class="muted" data-style="margin-top:4px">Faltan: <code>${esc(i.faltan.join(', '))}</code></p>` : ''}</div><span class="chip" data-style="border-color:${color};color:${color}">${ok ? 'Configurada' : 'Pendiente'}</span></div>`;
    }).join('');
    return titulo('Integraciones', '', 'Estado de credenciales y cuentas externas. Los valores nunca se muestran.') +
      `<div class="grid3">${kpi('Requeridas', r.resumen.total || 0)}${kpi('Configuradas', r.resumen.configuradas || 0, 'var(--tealL)')}${kpi('Pendientes', r.resumen.pendientes || 0, 'var(--yellow)')}</div>` +
      `<div class="card" data-style="padding:0">${filas || vacio('Sin integraciones registradas.')}</div>` +
      `<p class="muted" data-style="margin-top:12px">Completa las variables en <code>platform/backend/.env</code>. Ver <code>platform/CREDENCIALES.md</code>.</p>`;
  }

  // =====================================================================
  // ARMADO DE LA PANTALLA
  // =====================================================================
  const PAGINAS = { resumen: pgResumen, pedidos: pgPedidos, agenda: pgAgenda, incidencias: pgIncidencias, catalogo: pgCatalogo, promos: pgPromos, clientes: pgClientes, satisfaccion: pgSatisfaccion,
    inventario: pgInventario, proveedores: pgProveedores, caja: pgCaja, reportes: pgReportes, contenido: pgContenido, postulaciones: pgPostulaciones, equipo: pgEquipo, actividad: pgActividad, config: pgConfig, integraciones: pgIntegraciones };
  const DATO = { resumen: 'resumen', pedidos: 'pedidos', agenda: 'agenda', incidencias: 'incidencias', catalogo: 'productos', promos: 'cupones', clientes: 'clientes', satisfaccion: 'cal', inventario: 'checklist',
    proveedores: 'proveedores', caja: 'caja', reportes: 'reportes', contenido: 'faqs', postulaciones: 'postulaciones', equipo: 'turnos', actividad: 'actividad', config: 'config', integraciones: 'integraciones' };

  function contenido() {
    const aviso = st.error ? `<div class="alert error" role="alert" data-style="margin-bottom:14px">${esc(st.error)} <button class="btn ghost sm" data-act="reintentar" data-style="margin-left:10px">Reintentar</button></div>` : '';
    if (st.detalle) return aviso + pgDetalle();
    if (st.d[DATO[st.page]] === undefined) return aviso + (st.cargando ? '<div class="spin">Cargando…</div>' : '');
    return aviso + PAGINAS[st.page]();
  }
  function pintar() {
    const act = document.activeElement, foco = act && act.id === 'busq' ? act.selectionStart : null;
    const badge = st.d.resumen ? st.d.resumen.pedidos.nuevo : 0, u = sesion.usuario() || { nombre: '' };
    app.innerHTML = `<aside class="side"><div class="logo">Mr. WuauWuau<small>Portal Administrador</small></div>
      ${NAV.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([k, i, l]) => `<button class="nav ${st.page === k ? 'on' : ''}" data-act="nav" data-v="${k}">${i} ${l}${k === 'pedidos' && badge ? `<span class="badge">${badge}</span>` : ''}</button>`).join('')).join('')}
      <div class="grp">Sesión</div><button class="nav" data-act="salir">↩ Salir (${esc(u.nombre)})</button></aside><main class="main">${contenido()}</main>`;
    if (foco != null) { const b = $('#busq'); if (b) { b.focus(); try { b.setSelectionRange(foco, foco); } catch (e) {} } }
  }
  function ir(page) { st.page = page; st.detalle = null; st.error = null; st.q = ''; pintar(); cargar(page); }

  // =====================================================================
  // EVENTOS
  // =====================================================================
  let tBusq = null;
  app.addEventListener('input', (ev) => {
    if (!ev.target.dataset.q) return;
    st.q = ev.target.value; clearTimeout(tBusq); tBusq = setTimeout(() => cargar(st.page), 350);
  });
  app.addEventListener('change', (ev) => { if (ev.target.id === 'act-filtro') { st.actFiltro = ev.target.value; cargar('actividad'); } });
  app.addEventListener('submit', (ev) => {
    if (ev.target.id !== 'f-config') return;
    ev.preventDefault();
    const body = {}; new FormData(ev.target).forEach((v, k) => { body[k] = String(v).trim(); });
    const b = ev.target.querySelector('button'); b.disabled = true;
    api('PUT', '/config', body).then((c) => { st.d.config = c; P.toast('Configuración guardada'); }).catch((e) => { if (e.status === 401) return fallo(e); $('#m-err').innerHTML = `<div class="alert error" data-style="margin-top:12px">${esc(P.msgError(e))}</div>`; }).finally(() => { b.disabled = false; });
  });

  app.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act, v = t.dataset.v, id = v;
    if (t.tagName === 'A') ev.preventDefault();
    if (a === 'avanzar') ev.stopPropagation();
    switch (a) {
      case 'nav': return ir(v);
      case 'salir': sesion.salir(); st.d = {}; return pantallaLogin();
      case 'reintentar': return recargar();
      case 'irPedidos': st.tab.pedidos = v; return ir('pedidos');
      case 'tab': st.tab[t.dataset.g] = v; st.q = ''; return cargar(st.page);
      case 'abrir': return abrirPedido(id);
      case 'abrirDesde': st.page = 'pedidos'; return abrirPedido(id);
      case 'volver': st.detalle = null; pintar(); return cargar('pedidos');
      case 'avanzar': return hacer(api('POST', '/pedidos/' + encodeURIComponent(id) + '/estado', { estado: SIGUIENTE[t.dataset.s][0] }), 'Pedido ' + id + ' → ' + ESTADOS[SIGUIENTE[t.dataset.s][0]][1]);
      case 'cancelar': return confirmar('¿Cancelar ' + id + '?', 'El pedido pasará a cancelado. Si estaba cobrado, su ingreso en caja se anula.', 'Sí, cancelar', () => api('POST', '/pedidos/' + encodeURIComponent(id) + '/cancelar'));
      case 'pagar': return formulario('Marcar ' + id + ' como pagado', [{ id: 'metodo', label: 'Método de pago', tipo: 'select', opciones: [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia']], valor: 'efectivo' }], 'Confirmar cobro', (f) => api('POST', '/pedidos/' + encodeURIComponent(id) + '/pago', { pagado: true, metodo: f.metodo }));
      case 'despagar': return confirmar('¿Desmarcar el pago?', 'Se eliminará el ingreso de este pedido en la caja.', 'Sí, desmarcar', () => api('POST', '/pedidos/' + encodeURIComponent(id) + '/pago', { pagado: false }));
      case 'nuevoPedido': return nuevoPedido();
      case 'nuevaAgenda': return nuevaAgenda();
      case 'delAgenda': return confirmar('¿Quitar esta ubicación?', 'Dejará de mostrarse en el sitio.', 'Quitar', () => api('DELETE', '/agenda/' + id));
      case 'resolver': return hacer(api('POST', '/incidencias/' + id + '/resolver'), 'Incidencia resuelta');
      case 'editarProd': return editarProd(id);
      case 'nuevoProd': return nuevoProd();
      case 'toggleProd': { const p = st.d.productos.find(x => x.id === id); return hacer(api('PATCH', '/productos/' + encodeURIComponent(id), { activo: !p.activo }), p.nombre + (p.activo ? ' desactivado' : ' activado')); }
      case 'nuevoCupon': return formulario('Nuevo cupón', [{ id: 'codigo', label: 'Código (letras y números)', ph: 'VERANO10', req: true, max: 20 }, { id: 'porcentaje', label: 'Descuento (%)', tipo: 'number', min: 1, step: '1', req: true }], 'Crear', (f) => api('POST', '/cupones', { codigo: f.codigo.trim(), porcentaje: parseInt(f.porcentaje, 10) }));
      case 'toggleCupon': return hacer(api('PATCH', '/cupones/' + encodeURIComponent(id), { activo: t.dataset.a !== '1' }), 'Cupón ' + id + (t.dataset.a === '1' ? ' desactivado' : ' activado'));
      case 'verCliente': return verCliente(id);
      case 'ajuste': return ajuste(id);
      case 'minimo': return minimo(id);
      case 'nuevoInsumo': return nuevoInsumo();
      case 'editarChecklist': return editarChecklist();
      case 'nuevoProv': return nuevoProv();
      case 'toggleProv': return hacer(api('PATCH', '/proveedores/' + id, { activo: t.dataset.a !== '1' }));
      case 'delProv': return confirmar('¿Eliminar proveedor?', 'Se borra del directorio.', 'Eliminar', () => api('DELETE', '/proveedores/' + id));
      case 'rango': { const d = $('#r-desde').value, h = $('#r-hasta').value; if (!d || !h || d > h) return P.toast('Revisa las fechas: "Desde" no puede ser posterior a "Hasta".', 'error'); st.rango = { desde: d, hasta: h }; return cargar(st.page); }
      case 'gasto': return gasto();
      case 'nuevoTesti': return nuevoTesti();
      case 'editarTesti': return editarTesti(id);
      case 'toggleTesti': return hacer(api('PATCH', '/testimonios/' + id, { publicado: t.dataset.a !== '1' }), t.dataset.a === '1' ? 'Testimonio oculto' : 'Testimonio publicado');
      case 'delTesti': return confirmar('¿Eliminar testimonio?', 'No se puede deshacer.', 'Eliminar', () => api('DELETE', '/testimonios/' + id));
      case 'nuevaFaq': return nuevaFaq();
      case 'editarFaq': return editarFaq(id);
      case 'delFaq': return confirmar('¿Eliminar pregunta?', 'No se puede deshacer.', 'Eliminar', () => api('DELETE', '/faqs/' + id));
      case 'postEstado': return hacer(api('POST', '/postulaciones/' + id + '/estado', { estado: t.dataset.s }), 'Postulación actualizada');
      case 'nuevoStaff': return formulario('Agregar Staff', [{ id: 'nombre', label: 'Nombre', req: true, max: 40 }, campoPin], 'Crear', (f) => api('POST', '/usuarios', { nombre: f.nombre.trim(), pin: f.pin }), 'Esa persona entrará a la app de Staff con su nombre y este PIN.');
      case 'resetPin': return formulario('Restablecer PIN de ' + t.dataset.n, [campoPin], 'Guardar', (f) => api('PATCH', '/usuarios/' + id, { pin: f.pin }), 'También desbloquea la cuenta si estaba bloqueada.');
      case 'toggleUser': { const activo = t.dataset.a === '1'; return confirmar((activo ? 'Desactivar a ' : 'Activar a ') + t.dataset.n + '?', activo ? 'Dejará de poder entrar y se cierran sus sesiones.' : 'Podrá volver a entrar con su PIN.', activo ? 'Desactivar' : 'Activar', () => api('PATCH', '/usuarios/' + id, { activo: !activo })); }
      case 'reabrir': return confirmar('¿Reabrir el turno de ' + t.dataset.n + '?', 'Podrá volver a confirmar entregas hoy.', 'Reabrir', () => api('POST', '/turnos/' + id + '/reabrir', {}));
    }
  });

  function iniciar() { st.page = 'resumen'; st.detalle = null; st.d = {}; pintar(); cargar('resumen'); }
  setInterval(() => { if (sesion.tieneSesion() && !document.hidden && !$('#modal') && !st.detalle && ['resumen', 'pedidos'].includes(st.page)) cargar(st.page); }, 45000);
  if (sesion.tieneSesion()) iniciar(); else pantallaLogin();
})();
