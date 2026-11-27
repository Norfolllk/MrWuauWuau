// Lógica de las páginas públicas conectadas a la API. Cada módulo se activa solo si su contenedor existe.
// Todo el contenido que viene de la API se inserta con textContent / nodos DOM (nunca como HTML),
// así un texto con etiquetas (p. ej. un testimonio) se muestra como texto y no se ejecuta.
(function () {
  'use strict';
  var WW = window.WW;
  if (!WW) return;

  // ---------- utilidades ----------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, props) {
    var e = document.createElement(tag);
    var p = props || {};
    Object.keys(p).forEach(function (k) {
      var v = p[k];
      if (v === false || v == null) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      kids.forEach(function (c) { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
    }
    return e;
  }
  var money = function (n) { return '$' + Number(n).toFixed(2); };
  var imagenSegura = function (s) { return typeof s === 'string' && /^assets\/img\/[\w.-]+\.(webp|png|jpe?g)$/i.test(s); };
  var estrellas = function (n) { n = Math.max(0, Math.min(5, Number(n) || 0)); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); };
  function aviso(tipo, texto, accion) {
    return h('div', { class: 'alert alert-' + tipo, role: tipo === 'error' ? 'alert' : 'status' }, h('span', { text: texto }), accion || null);
  }
  var WORDMARK = { 'fruti-chelada': 'assets/img/title-fruti.webp', 'gomi-chelada': 'assets/img/title-gomi.webp', 'special-chelada': 'assets/img/title-special.webp' };

  // ---------- clave contra pedidos duplicados ----------
  // Misma clave = mismo pedido: si el envío se repite por mala señal, el servidor devuelve el que ya creó.
  // La clave cambia si el contenido cambia, y se renueva tras cada pedido exitoso.
  function hashTexto(t) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
    return Promise.resolve(('00000000' + (h >>> 0).toString(16)).slice(-8) + ('0000' + t.length.toString(16)).slice(-4) + '0000000000');
  }
  var SALT_KEY = 'ww_idem_salt';
  function salt() {
    try {
      var s = sessionStorage.getItem(SALT_KEY);
      if (!s) { s = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem(SALT_KEY, s); }
      return s;
    } catch (e) { return 'sinsesion' + Date.now().toString(36); }
  }
  function renovarSalt() { try { sessionStorage.removeItem(SALT_KEY); } catch (e) {} }

  // ---------- carrito (solo productos y cantidades; sin datos personales) ----------
  var KEY = 'ww_cart_v1';
  var cart = {
    get: function () { try { var c = JSON.parse(sessionStorage.getItem(KEY) || '{}'); return c && typeof c === 'object' && !Array.isArray(c) ? c : {}; } catch (e) { return {}; } },
    set: function (c) { try { sessionStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* modo privado: se ignora */ } },
    setQty: function (id, q) { var c = this.get(); q = Math.max(0, Math.min(99, parseInt(q, 10) || 0)); if (q) c[id] = q; else delete c[id]; this.set(c); return q; },
    add: function (id) { return this.setQty(id, (this.get()[id] || 0) + 1); },
    clear: function () { this.set({}); },
    count: function () { var c = this.get(); return Object.keys(c).reduce(function (s, k) { return s + (c[k] || 0); }, 0); }
  };

  // ---------- Catálogo ----------
  function initCatalogo() {
    var root = $('#catalogo-root');
    if (!root) return;
    var barra = $('#carrito-barra'), cuenta = $('#carrito-cuenta');
    function refrescarBarra() { var n = cart.count(); if (cuenta) cuenta.textContent = n; if (barra) barra.hidden = n === 0; }

    function tarjeta(p) {
      var imagen = imagenSegura(p.imagen)
        ? h('img', { src: p.imagen, alt: p.nombre, loading: 'lazy' })
        : h('div', { class: 'emoji-ph', 'aria-hidden': 'true', text: p.emoji || '🍬' });
      var titulo = WORDMARK[p.id]
        ? h('img', { class: 'inline-logo', src: WORDMARK[p.id], alt: p.nombre })
        : h('h3', { text: p.nombre });
      var btn = h('button', { class: 'btn btn-primary', type: 'button', onclick: function () {
        cart.add(p.id); refrescarBarra(); btn.textContent = 'Agregado ✓'; setTimeout(function () { btn.textContent = 'Agregar al pedido'; }, 1200);
      } }, 'Agregar al pedido');
      return h('div', { class: 'card' }, imagen, titulo, h('p', { text: p.descripcion || '' }), h('div', { class: 'price', text: money(p.precio) }), btn);
    }
    function seccion(titulo, lista, cols) {
      if (!lista.length) return null;
      return h('section', null, h('div', { class: 'container' }, h('h2', { class: 'section-title', text: titulo }), h('div', { class: 'grid ' + cols }, lista.map(tarjeta))));
    }
    function cargar() {
      root.replaceChildren(h('div', { class: 'container' }, h('p', { class: 'muted', text: 'Cargando catálogo…' })));
      WW.get('/catalogo').then(function (r) {
        var ps = r.productos || [];
        var nodos = [seccion('Combos', ps.filter(function (p) { return p.tipo === 'combo'; }), 'grid-3'),
                     seccion('Productos individuales', ps.filter(function (p) { return p.tipo === 'individual'; }), 'grid-3')].filter(Boolean);
        if (!nodos.length) nodos = [h('div', { class: 'container' }, aviso('info', 'Por ahora no hay productos disponibles. ¡Vuelve pronto!'))];
        root.replaceChildren.apply(root, nodos);
        refrescarBarra();
      }).catch(function (e) {
        root.replaceChildren(h('div', { class: 'container' }, aviso('error', WW.mensajeError(e), h('button', { class: 'btn btn-outline', type: 'button', onclick: cargar }, 'Reintentar'))));
      });
    }
    cargar();
  }

  // ---------- Pedido (agendar_servicio.html) ----------
  function initPedido() {
    var form = $('#pedido-form');
    if (!form) return;
    var listaEl = $('#pedido-productos'), totalEl = $('#pedido-total'), cuponMsg = $('#cupon-msg'), errBox = $('#pedido-errores'), ok = $('#pedido-ok'), btn = $('#pedido-enviar');
    var productos = [], cuponAplicado = null, enviando = false, tCupon = null;
    var $f = function (n) { return form.elements[n]; };

    function subtotal() { var c = cart.get(); return productos.reduce(function (s, p) { return s + p.precio * (c[p.id] || 0); }, 0); }
    function pintarTotal() {
      var sub = subtotal();
      var desc = cuponAplicado ? cuponAplicado.descuento : 0;
      totalEl.replaceChildren(
        h('div', { class: 'item-line' }, h('span', { text: 'Subtotal' }), h('span', { text: money(sub) })),
        cuponAplicado ? h('div', { class: 'item-line' }, h('span', { text: 'Cupón ' + cuponAplicado.codigo + ' (−' + cuponAplicado.porcentaje + '%)' }), h('span', { text: '−' + money(desc) })) : null,
        h('div', { class: 'item-line total' }, h('strong', { text: 'Total estimado' }), h('strong', { text: money(Math.max(0, sub - desc)) })),
        h('p', { class: 'form-note', text: 'El total final lo calcula y confirma el servidor al enviar.' }));
    }
    function pintarProductos() {
      var c = cart.get();
      if (!productos.length) { listaEl.replaceChildren(aviso('info', 'No hay productos disponibles por ahora.')); return; }
      listaEl.replaceChildren.apply(listaEl, productos.map(function (p) {
        var q = h('strong', { class: 'qty-n', text: String(c[p.id] || 0), 'aria-live': 'polite' });
        function cambiar(d) { var n = cart.setQty(p.id, (cart.get()[p.id] || 0) + d); q.textContent = n; revalidarCupon(); pintarTotal(); }
        return h('div', { class: 'prod-row' },
          h('span', { class: 'prod-name' }, (p.emoji || '') + ' ' + p.nombre, h('small', { text: money(p.precio) })),
          h('span', { class: 'stepper' },
            h('button', { type: 'button', 'aria-label': 'Quitar uno de ' + p.nombre, onclick: function () { cambiar(-1); } }, '−'), q,
            h('button', { type: 'button', 'aria-label': 'Agregar uno de ' + p.nombre, onclick: function () { cambiar(1); } }, '+')));
      }));
    }
    function revalidarCupon() { if (cuponAplicado) { clearTimeout(tCupon); tCupon = setTimeout(function () { aplicarCupon(true); }, 250); } }
    function aplicarCupon(silencioso) {
      var codigo = ($f('cupon').value || '').trim();
      cuponAplicado = null;
      if (!codigo) { cuponMsg.textContent = ''; pintarTotal(); return; }
      var sub = subtotal();
      if (sub <= 0) { cuponMsg.textContent = 'Agrega productos para usar el cupón.'; pintarTotal(); return; }
      WW.post('/cupones/validar', { codigo: codigo, subtotal: Math.round(sub * 100) / 100 }).then(function (r) {
        if (r.valido) { cuponAplicado = r; cuponMsg.textContent = '✓ Cupón ' + r.codigo + ' aplicado'; cuponMsg.className = 'form-note ok'; }
        else { cuponMsg.textContent = 'Ese cupón no existe o no está activo.'; cuponMsg.className = 'form-note bad'; }
        pintarTotal();
      }).catch(function (e) { if (!silencioso) { cuponMsg.textContent = WW.mensajeError(e); cuponMsg.className = 'form-note bad'; } });
    }
    function errores(msgs, extra) { errBox.replaceChildren(msgs.length ? aviso('error', msgs.join(' '), extra || null) : ''); if (msgs.length) errBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }

    // Si la API no responde, no se pierde el pedido: se ofrece enviarlo por WhatsApp.
    function respaldoWhatsApp(items) {
      var lineas = items.map(function (i) { var p = productos.find(function (x) { return x.id === i.producto_id; }); return '• ' + i.cantidad + ' × ' + (p ? p.nombre : i.producto_id); });
      var txt = ['Hola, quiero hacer un pedido:'].concat(lineas, [
        'Nombre: ' + $f('nombre').value, 'Teléfono: ' + $f('telefono').value, 'Entrega: ' + $f('tipo_entrega').options[$f('tipo_entrega').selectedIndex].text,
        $f('direccion').value ? 'Dirección: ' + $f('direccion').value : '', 'Picor: ' + $f('picor').value, $f('cupon').value ? 'Cupón: ' + $f('cupon').value : '', $f('notas').value ? 'Notas: ' + $f('notas').value : ''
      ]).filter(Boolean).join('\n');
      return h('a', { class: 'btn btn-primary', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + WW.whatsapp + '?text=' + encodeURIComponent(txt) }, 'Enviar mi pedido por WhatsApp');
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (enviando) return;
      var c = cart.get();
      var items = productos.filter(function (p) { return c[p.id] > 0; }).map(function (p) { return { producto_id: p.id, cantidad: c[p.id], picor: $f('picor').value }; });
      var msgs = [];
      if (!items.length) msgs.push('Agrega al menos un producto.');
      if (($f('nombre').value || '').trim().length < 2) msgs.push('Escribe tu nombre.');
      if (($f('telefono').value || '').replace(/\D/g, '').length < 7) msgs.push('Escribe un teléfono válido.');
      if ($f('tipo_entrega').value !== 'recoger' && !($f('direccion').value || '').trim()) msgs.push('La dirección es obligatoria para domicilio o evento.');
      errores(msgs);
      if (msgs.length) return;

      var body = { nombre: $f('nombre').value.trim(), telefono: $f('telefono').value.trim(), tipo_entrega: $f('tipo_entrega').value, items: items };
      if ($f('direccion').value.trim()) body.direccion = $f('direccion').value.trim();
      if ($f('notas').value.trim()) body.notas = $f('notas').value.trim();
      if ($f('cupon').value.trim()) body.cupon = $f('cupon').value.trim();
      if ($f('fecha').value) body.fecha_solicitada = new Date($f('fecha').value).toISOString();

      enviando = true; btn.disabled = true; btn.textContent = 'Enviando…';
      hashTexto(JSON.stringify(body)).then(function (hx) {
        body.idempotency_key = salt() + ':' + hx.slice(0, 24);
        return WW.post('/pedidos', body);
      }).then(function (r) {
        renovarSalt();
        cart.clear(); cuponAplicado = null; form.reset(); form.hidden = true;
        ok.hidden = false;
        try { if (r.token) localStorage.setItem('ww_site_token_' + r.id, r.token); } catch (e) {}
        ok.replaceChildren(
          h('h2', { text: '¡Pedido enviado! 🎉' }),
          h('p', { text: 'Guarda tu código para seguir el pedido:' }),
          h('div', { class: 'codigo-pedido', text: r.id }),
          h('p', { text: 'Total: ' + money(r.total) + (r.descuento ? ' (ahorraste ' + money(r.descuento) + ')' : '') }),
          h('div', { class: 'acciones' },
            r.whatsapp ? h('a', { class: 'btn btn-primary', target: '_blank', rel: 'noopener', href: r.whatsapp }, 'Avisar por WhatsApp') : null,
            h('a', { class: 'btn btn-outline', href: 'seguimiento.html?codigo=' + encodeURIComponent(r.id) + '&token=' + encodeURIComponent(r.token || '') }, 'Seguir mi pedido')),
          h('p', { class: 'form-note', text: 'Te contactaremos para confirmar la entrega o recogida.' }));
        ok.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }).catch(function (e) {
        if (e.code === 'producto_no_disponible') { cargar(); }
        if (e.code === 'cupon_invalido') { cuponAplicado = null; pintarTotal(); }
        var extra = null;
        if (e.network) extra = h('span', null, ' ', respaldoWhatsApp(items), h('small', { class: 'form-note', text: ' Si no estás seguro de que se envió, avísanos por WhatsApp antes de reintentar para no duplicar el pedido.' }));
        errores([WW.mensajeError(e)], extra);
      }).finally(function () { enviando = false; btn.disabled = false; btn.textContent = 'Enviar pedido'; });
    });

    form.elements.tipo_entrega.addEventListener('change', function () {
      var envio = $f('tipo_entrega').value !== 'recoger'; $('#direccion-wrap').hidden = !envio; $f('direccion').required = envio;
    });
    $('#cupon-aplicar').addEventListener('click', function () { aplicarCupon(false); });
    $f('cupon').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); aplicarCupon(false); } });
    var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); $f('fecha').min = d.toISOString().slice(0, 16);

    function cargar() {
      listaEl.replaceChildren(h('p', { class: 'muted', text: 'Cargando productos…' }));
      WW.get('/catalogo').then(function (r) {
        productos = r.productos || [];
        var c = cart.get(); Object.keys(c).forEach(function (id) { if (!productos.some(function (p) { return p.id === id; })) cart.setQty(id, 0); }); // quita lo que ya no existe
        pintarProductos(); pintarTotal();
      }).catch(function (e) {
        listaEl.replaceChildren(aviso('error', WW.mensajeError(e), h('button', { class: 'btn btn-outline', type: 'button', onclick: cargar }, 'Reintentar')));
        btn.disabled = true;
      });
    }
    cargar();
  }

  // ---------- Seguimiento ----------
  var PASOS = [['nuevo', '🆕', 'Recibido'], ['en_preparacion', '🍳', 'Preparando'], ['listo', '✅', 'Listo'], ['entregado', '📦', 'Entregado']];
  function pintarSeguimiento(s) {
    var cont = $('#seg-resultado');
    var idx = PASOS.findIndex(function (p) { return p[0] === s.estado; });
    var pasos = s.estado === 'cancelado' ? [h('p', { class: 'cancelado', text: '✖ ' + s.mensaje })] : [
      h('ol', { class: 'pasos', 'aria-label': 'Avance del pedido' }, PASOS.map(function (p, i) {
        var cls = i < idx || s.estado === 'entregado' ? 'hecho' : i === idx ? 'actual' : '';
        return h('li', { class: cls, 'aria-current': i === idx ? 'step' : false }, h('span', { class: 'punto', text: cls === 'hecho' ? '✓' : p[1] }), h('span', { text: p[2] }));
      })),
      h('p', { class: 'seg-mensaje', text: s.mensaje })];
    var acciones = accionesSeguimiento(s);
    cont.replaceChildren.apply(cont, [h('div', { class: 'card' },
      h('div', { class: 'seg-cab' }, h('strong', { class: 'codigo-pedido sm', text: s.id }), h('span', { class: 'muted', text: s.tipo_entrega === 'recoger' ? 'Recoger en el stand' : s.tipo_entrega === 'domicilio' ? 'A domicilio' : 'Evento' })),
      pasos,
      h('div', { class: 'seg-items' }, (s.items || []).map(function (i) { return h('div', { class: 'item-line' }, h('span', { text: i.cantidad + ' × ' + i.nombre })); })),
      h('div', { class: 'item-line total' }, h('strong', { text: 'Total' }), h('strong', { text: money(s.total) })))].concat(acciones ? [acciones] : []));
  }

  // "Volver a pedir" y "Calificar": sin cuenta. Calificar pide el código (ya lo tiene) y los últimos 4 dígitos del teléfono del pedido.
  function accionesSeguimiento(s) {
    var caja = h('div', { class: 'card', style: 'margin-top:14px' });
    var items = (s.items || []).filter(function (i) { return i.producto_id; });
    if (s.estado !== 'cancelado' && items.length) {
      caja.append(h('button', { class: 'btn btn-outline', type: 'button', onclick: function () {
        var c = {}; items.forEach(function (i) { c[i.producto_id] = Math.min(99, (c[i.producto_id] || 0) + i.cantidad); });
        cart.set(c); location.href = 'agendar_servicio.html';
      } }, '🔁 Volver a pedir esto'));
    }
    if (s.estado === 'entregado') {
      if (s.calificado) { caja.append(h('p', { class: 'form-note ok', style: 'margin-top:12px', text: '⭐ Ya calificaste este pedido. ¡Gracias!' })); }
      else {
        var nota = 5, msg = h('div', { 'aria-live': 'polite' }), botones = [];
        var pintar = function () { botones.forEach(function (b, i) { b.className = 'star' + (i < nota ? ' on' : ''); b.setAttribute('aria-pressed', i < nota); }); };
        for (var i = 1; i <= 5; i++) (function (n) {
          botones.push(h('button', { type: 'button', 'aria-label': n + ' estrellas', onclick: function () { nota = n; pintar(); } }, '★'));
        })(i);
        var fin = h('input', { type: 'text', inputmode: 'numeric', maxlength: '4', pattern: '[0-9]{4}', placeholder: 'Últimos 4 dígitos de tu teléfono', required: true, 'aria-label': 'Últimos 4 dígitos de tu teléfono' });
        var com = h('textarea', { rows: '2', maxlength: '300', placeholder: '¿Cómo estuvo tu pedido? (opcional)', 'aria-label': 'Comentario' });
        var enviar = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Enviar calificación');
        var form = h('form', { class: 'calificar' }, h('h3', { text: '⭐ Califica tu pedido' }), h('div', { class: 'starpick' }, botones), com, fin, enviar, msg);
        pintar();
        form.addEventListener('submit', function (ev) {
          ev.preventDefault(); enviar.disabled = true; msg.replaceChildren();
          var body = { estrellas: nota, telefono_fin: fin.value.trim() }; if (com.value.trim()) body.comentario = com.value.trim();
          WW.post('/seguimiento/' + encodeURIComponent(s.id) + '/calificacion', body).then(function () {
            form.replaceChildren(h('p', { class: 'form-note ok', text: '⭐ ¡Gracias por tu calificación!' }));
          }).catch(function (e) {
            var t = e.code === 'no_verificado' ? 'No pudimos verificar los datos. Revisa los últimos 4 dígitos del teléfono con el que hiciste el pedido.'
              : e.code === 'ya_calificado' ? 'Este pedido ya fue calificado.' : WW.mensajeError(e);
            msg.replaceChildren(aviso('error', t)); enviar.disabled = false;
          });
        });
        caja.append(form);
      }
    }
    return caja.childNodes.length ? caja : null;
  }
  function initSeguimiento() {
    var form = $('#track-form');
    if (!form) return;
    var input = $('#codigo'), cont = $('#seg-resultado'), btn = $('#track-btn');
    function consultar(codigo, token) {
      codigo = String(codigo || '').trim().toUpperCase();
      if (!codigo) { cont.replaceChildren(aviso('info', 'Escribe el c�digo de tu pedido (ej. WW-1027).')); return; }
      var clave = token;
      if (!clave) { try { clave = localStorage.getItem('ww_site_token_' + codigo) || ''; } catch (e) { clave = ''; } }
      if (!clave) {
        cont.replaceChildren(aviso('info', 'Usa el enlace completo de tu pedido (incluye un token) o vuelve a crear el pedido desde este navegador.'));
        return;
      }
      btn.disabled = true; cont.replaceChildren(h('p', { class: 'muted', text: 'Buscando.' }));
      WW.get('/seguimiento/' + encodeURIComponent(codigo) + '?token=' + encodeURIComponent(clave)).then(pintarSeguimiento).catch(function (e) {
        cont.replaceChildren(aviso(e.status === 404 ? 'info' : 'error', e.status === 404 ? 'No encontramos ese código. Revisa que esté bien escrito (ej. WW-1027).' : WW.mensajeError(e)));
      }).finally(function () { btn.disabled = false; });
    }
    form.addEventListener('submit', function (ev) { ev.preventDefault(); consultar(input.value); });
    var params = new URLSearchParams(location.search);
    var qs = params.get('codigo');
    if (qs) { input.value = qs.slice(0, 20); consultar(qs.slice(0, 20), params.get('token') || ''); }
  }

  // ---------- Testimonios y preguntas frecuentes ----------
  function initTestimonios() {
    var root = $('#testimonios-root'); if (!root) return;
    WW.get('/testimonios').then(function (r) {
      var t = r.testimonios || [];
      if (!t.length) { root.replaceChildren(aviso('info', 'Pronto compartiremos aquí lo que dicen nuestros clientes. ¡Tu opinión puede ser la primera!')); return; }
      root.replaceChildren.apply(root, t.map(function (x) {
        return h('div', { class: 'card' }, h('div', { class: 'stars', 'aria-label': x.estrellas + ' de 5 estrellas', text: estrellas(x.estrellas) }),
          h('p', { text: '“' + x.texto + '”' }), h('div', { class: 'testimonial-name', text: x.nombre }));
      }));
    }).catch(function (e) { root.replaceChildren(aviso('error', WW.mensajeError(e))); });
  }
  function initFaqs() {
    var root = $('#faqs-root'); if (!root) return;
    WW.get('/faqs').then(function (r) {
      var f = r.faqs || [];
      if (!f.length) { root.replaceChildren(aviso('info', 'Pronto agregaremos las preguntas más frecuentes.')); return; }
      root.replaceChildren.apply(root, f.map(function (x) {
        var a = h('div', { class: 'faq-a' }, h('p', { text: x.respuesta }));
        var item = h('div', { class: 'faq-item' });
        var q = h('button', { class: 'faq-q', type: 'button', 'aria-expanded': 'false', onclick: function () {
          var abierto = item.classList.toggle('open'); q.setAttribute('aria-expanded', abierto); a.style.maxHeight = abierto ? a.scrollHeight + 'px' : null;
        } }, h('span', { text: x.pregunta }), h('span', { class: 'icon', 'aria-hidden': 'true', text: '+' }));
        item.append(q, a); return item;
      }));
    }).catch(function (e) { root.replaceChildren(aviso('error', WW.mensajeError(e))); });
  }

  // ---------- Contacto: horario y stand de hoy ----------
  function initContacto() {
    var hor = $('#info-horario'), stand = $('#info-stand'); if (!hor && !stand) return;
    if (hor) WW.get('/config').then(function (c) {
      if (c.horario && !/por confirmar/i.test(c.horario)) { hor.textContent = c.horario; hor.closest('[hidden]') && (hor.closest('[hidden]').hidden = false); }
    }).catch(function () {});
    if (stand) WW.get('/stand-hoy').then(function (r) {
      var s = (r.stand || [])[0];
      if (s) { stand.textContent = s.lugar + ' · ' + s.desde + ' a ' + s.hasta; stand.closest('[hidden]') && (stand.closest('[hidden]').hidden = false); }
    }).catch(function () {});
  }

  // ---------- Trabaja con nosotros ----------
  function initTrabajo() {
    var form = $('#trabajo-form'); if (!form) return;
    var msg = $('#trabajo-msg'), btn = $('#trabajo-enviar'), enviando = false;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); if (enviando) return;
      var f = form.elements, body = { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), puesto: f.puesto.value };
      if (f.mensaje.value.trim()) body.mensaje = f.mensaje.value.trim();
      enviando = true; btn.disabled = true; msg.replaceChildren();
      WW.post('/postulaciones', body).then(function () {
        form.reset(); msg.replaceChildren(aviso('ok', '¡Gracias! Recibimos tu postulación y te contactaremos.'));
      }).catch(function (e) {
        var extra = e.network ? h('a', { class: 'btn btn-outline', target: '_blank', rel: 'noopener',
          href: 'https://wa.me/' + WW.whatsapp + '?text=' + encodeURIComponent('Hola, quiero postular como ' + body.puesto + '. Soy ' + body.nombre + ' (' + body.telefono + '). ' + (body.mensaje || '')) }, 'Enviar por WhatsApp') : null;
        msg.replaceChildren(aviso('error', WW.mensajeError(e), extra));
      }).finally(function () { enviando = false; btn.disabled = false; });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCatalogo(); initPedido(); initSeguimiento(); initTestimonios(); initFaqs(); initContacto(); initTrabajo();
  });
})();
