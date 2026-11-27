/* ============================================================
   pedido.js — version original con picante + WhatsApp
   Lee mrwuau_cart, muestra tabla con nivel de picante,
   guarda en mrwuau_orders, y abre WhatsApp para confirmar.
   ============================================================ */
try {
(function() {
  var CART_KEY = 'mrwuau_cart';
  var cart = [];
  try {
    var saved = localStorage.getItem(CART_KEY);
    if (saved) { var parsed = JSON.parse(saved); if (Array.isArray(parsed)) cart = parsed; }
  } catch(e) { console.warn('PEDIDO: load cart error', e); }

  if (!cart.length) {
    var orderForm = document.getElementById('orderForm');
    if (orderForm) {
      orderForm.innerHTML = '<div class="pedido-empty">Tu carrito est\u00E1 vac\u00EDo. <a href="catalogo.html">Agrega productos desde el cat\u00E1logo</a>.</div>';
    }
    return;
  }

  var SPICE_OPTIONS = [
    { value: 'Suave \uD83C\uDF31', label: 'Suave \uD83C\uDF31' },
    { value: 'Medio \uD83C\uDF36\uFE0F', label: 'Medio \uD83C\uDF36\uFE0F' },
    { value: 'Picante \uD83C\uDF36\uFE0F\uD83C\uDF36\uFE0F', label: 'Picante \uD83C\uDF36\uFE0F\uD83C\uDF36\uFE0F' },
    { value: 'WuauWuau \uD83D\uDD25', label: 'WuauWuau \uD83D\uDD25' }
  ];

  var orderForm = document.getElementById('orderForm');
  if (!orderForm) return;

  var formatMoney = function(n) {
    return '$' + (n || 0).toFixed(2).replace('.', ',');
  };

  var escHtml = function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  var spiceOptionsHtml = function() {
    var opts = '';
    for (var i = 0; i < SPICE_OPTIONS.length; i++) {
      opts += '<option value="' + escHtml(SPICE_OPTIONS[i].value) + '">' + escHtml(SPICE_OPTIONS[i].label) + '</option>';
    }
    return opts;
  };

  var getSelectedSpices = function() {
    var selects = document.querySelectorAll('.spice-select');
    var spices = [];
    selects.forEach(function(sel) { spices.push(sel.value); });
    return spices;
  };

  var generateTrackingId = function() {
    var year = new Date().getFullYear();
    var key = 'mrwuau_tracking_counter';
    var counter = 1;
    try { var saved = localStorage.getItem(key); if (saved) counter = parseInt(saved, 10) || 1; } catch(e) {}
    localStorage.setItem(key, String(counter + 1));
    return 'WW-' + year + '-' + String(counter).padStart(4, '0');
  };

  /* ── Shared pending state ── */
  var _pendingMsg = null;
  var _pendingTrackingId = null;
  var _pendingPhone = '593983363375';

  /* ── Confirm and open WhatsApp ── */
  var confirmarPedido = function() {
    if (!_pendingMsg) return;
    var url = 'https://wa.me/' + _pendingPhone + '?text=' + encodeURIComponent(_pendingMsg);
    window.open(url, '_blank');
    try { localStorage.setItem('mrwuau_cart', '[]'); } catch(e) {}
    if (window.__cart) { window.__cart = []; }
    var confirmEl = document.getElementById('pedidoConfirmacion');
    if (confirmEl) {
      confirmEl.innerHTML = '<div class="pedido-confirm-enviado"><span data-style="font-size:2rem">\u2705</span><p data-style="margin:8px 0 0;font-weight:700;color:var(--teal-deep)">\u00A1Pedido enviado por WhatsApp!</p><p data-style="margin:4px 0 0;font-size:0.85rem;color:var(--ink-soft)">C\u00F3digo de seguimiento: <strong data-style="color:var(--orange)">' + _pendingTrackingId + '</strong></p><p data-style="margin:6px 0 0"><a href="catalogo.html" class="form-submit" data-style="display:inline-block;width:auto;padding:10px 24px;text-decoration:none;font-size:0.85rem">Seguir comprando</a></p></div>';
    }
  };

  /* ── Reset everything ── */
  var nuevoPedido = function() {
    try { localStorage.setItem('mrwuau_cart', '[]'); } catch(e) {}
    if (window.__cart) { window.__cart = []; }
    _pendingMsg = null;
    _pendingTrackingId = null;
    buildForm();
  };

  /* ── Save order and show confirmation step ── */
  var sendWhatsApp = function() {
    var nombre = document.getElementById('pedidoNombre').value.trim() || 'Cliente';
    var direccion = document.getElementById('pedidoDireccion').value.trim() || 'Sin direcci\u00F3n';
    var spices = getSelectedSpices();
    var trackingId = generateTrackingId();
    var total = 0;
    cart.forEach(function(i) { total += i.price * i.qty; });

    /* ── Save order to mrwuau_orders ── */
    var order = {
      id: trackingId,
      fecha: new Date().toISOString(),
      nombre: nombre,
      direccion: direccion,
      items: [],
      total: total,
      status: 0,
      statusUpdated: new Date().toISOString()
    };
    var rowIdx = 0;
    cart.forEach(function(item) {
      for (var u = 0; u < item.qty; u++) {
        order.items.push({
          name: item.name,
          price: item.price,
          picante: spices[rowIdx] || 'Suave \uD83C\uDF31'
        });
        rowIdx++;
      }
    });
    var ordersKey = 'mrwuau_orders';
    var orders = [];
    try { var savedOrders = localStorage.getItem(ordersKey); if (savedOrders) orders = JSON.parse(savedOrders); } catch(e) {}
    if (!Array.isArray(orders)) orders = [];
    orders.unshift(order);
    try { localStorage.setItem(ordersKey, JSON.stringify(orders)); } catch(e) {}

    /* ── Save to GEVIS Mkt / Ventas form store ── */
    var gevisKey = 'gevis_form_Mkt / Ventas';
    var gevisRecords = [];
    try { var savedGevis = localStorage.getItem(gevisKey); if (savedGevis) gevisRecords = JSON.parse(savedGevis); } catch(e) {}
    if (!Array.isArray(gevisRecords)) gevisRecords = [];
    var gevisRecord = {
      _id: 'o' + Date.now() + Math.floor(Math.random() * 1000),
      _ts: new Date().toISOString(),
      _user: 'Sistema',
      fecha: new Date().toISOString().slice(0, 10),
      etapa: 'Lead calificado',
      cliente: nombre,
      empresa: 'Cliente directo',
      contacto: 'WhatsApp',
      vendedor: 'Sistema',
      producto: order.items.map(function(it) { return it.name + ' (' + it.picante + ')'; }).join(', '),
      cantidad: String(order.items.length),
      precio: String(total),
      descuento: '0',
      subtotal: total.toFixed(2),
      canal: 'Directo',
      probCierre: '70',
      fechaCierre: '',
      motivoPerd: '\u2014',
      notas: 'Pedido ' + trackingId + ' \u2014 ' + direccion
    };
    gevisRecords.unshift(gevisRecord);
    try { localStorage.setItem(gevisKey, JSON.stringify(gevisRecords)); } catch(e) {}

    /* ── Build WhatsApp message ── */
    var msg = '\u00A1Hola Mr. WuauWuau! \uD83C\uDF36\uFE0F\n\n';
    msg += '\uD83D\uDCCD *Pedido:* ' + trackingId + '\n';
    msg += '\uD83E\uDDD1\u200D\uD83C\uDF73 *Cliente:* ' + nombre + '\n\n';
    msg += '\uD83D\uDCCB *Detalle:*\n';
    rowIdx = 0;
    cart.forEach(function(item) {
      for (var u = 0; u < item.qty; u++) {
        var sp = spices[rowIdx] || 'Suave \uD83C\uDF31';
        msg += '\u2022 ' + item.name + ' \u2014 ' + formatMoney(item.price) + ' (' + sp + ')\n';
        rowIdx++;
      }
    });
    msg += '\n\uD83D\uDCB0 *Total:* ' + formatMoney(total);
    msg += '\n\uD83D\uDCCD *Direcci\u00F3n:* ' + direccion;
    msg += '\n\n\u00A1Gracias! \uD83E\uDDCD\uD83C\uDF36\uFE0F';

    _pendingMsg = msg;
    _pendingTrackingId = trackingId;

    /* ── Disable first button, show confirmation below ── */
    var firstBtn = document.getElementById('pedidoWhatsapp');
    if (firstBtn) firstBtn.disabled = true;

    showConfirmacion(nombre, direccion, trackingId, total);
    
    /* ── Optional: try to sync to backend if ApiClient exists ── */
    if (typeof ApiClient !== 'undefined' && ApiClient && typeof ApiClient.post === 'function' && navigator.onLine) {
      var payload = {
        items: order.items.map(function(i) {
          return { nombre: i.name, picante: i.picante, precio: i.price };
        }),
        total: total,
        clienteNombre: nombre,
        clienteDireccion: direccion,
        trackingId: trackingId,
        origen: 'web'
      };
      ApiClient.post('/pedidos', payload).catch(function(e) { console.warn('PEDIDO: backend sync fail (non-critical)', e); });
    }
  };

  /* ── Render confirmation box below the form ── */
  var showConfirmacion = function(nombre, direccion, trackingId, total) {
    var confirmEl = document.getElementById('pedidoConfirmacion');
    if (!confirmEl) {
      var div = document.createElement('div');
      div.id = 'pedidoConfirmacion';
      orderForm.parentNode.appendChild(div);
      confirmEl = div;
    }
    confirmEl.innerHTML = '' +
      '<div class="pedido-confirm-box">' +
        '<div class="pedido-confirm-step"><span class="step-badge done">1</span> Datos del pedido guardados</div>' +
        '<div class="pedido-confirm-step active"><span class="step-badge">2</span> Revisa y confirma</div>' +
        '<div class="pedido-confirm-body">' +
          '<p><strong>Cliente:</strong> ' + escHtml(nombre) + '</p>' +
          '<p><strong>Direcci\u00F3n:</strong> ' + escHtml(direccion) + '</p>' +
          '<p><strong>Total:</strong> ' + formatMoney(total) + '</p>' +
          '<p><strong>C\u00F3digo de pedido:</strong> <span class="pedido-tracking-code">' + trackingId + '</span></p>' +
        '</div>' +
        '<div class="pedido-confirm-actions">' +
          '<button class="btn-confirmar-wa" id="btnConfirmarWhatsApp">Confirmar pedido \u2014 C\u00F3digo: ' + trackingId + '</button>' +
          '<button class="btn-nuevo-pedido" id="btnNuevoPedido">Nuevo pedido / Reiniciar solicitud</button>' +
        '</div>' +
      '</div>';
    document.getElementById('btnConfirmarWhatsApp').addEventListener('click', confirmarPedido);
    document.getElementById('btnNuevoPedido').addEventListener('click', nuevoPedido);
  };

  /* ── Build the order form ── */
  var buildForm = function() {
    if (!cart.length) {
      orderForm.innerHTML = '<div class="pedido-empty">Tu carrito est\u00E1 vac\u00EDo. <a href="catalogo.html">Agrega productos desde el cat\u00E1logo</a>.</div>';
      return;
    }

    var html = '';
    html += '<h3>Arma tu pedido</h3>';
    html += '<div class="field"><label>Nombre</label><input type="text" id="pedidoNombre" placeholder="Tu nombre"></div>';
    html += '<div class="pedido-table"><div class="pedido-header"><span class="col-combo">Combo</span><span class="col-picante">Nivel de picante</span><span class="col-total">Subtotal</span></div>';

    var overallTotal = 0;
    var rowIdx = 0;
    cart.forEach(function(item) {
      for (var u = 0; u < item.qty; u++) {
        overallTotal += item.price;
        html += '<div class="pedido-row" data-row="' + rowIdx + '">' +
          '<span class="col-combo">' + escHtml(item.name) + ' \u2014 ' + formatMoney(item.price) + '</span>' +
          '<span class="col-picante"><select class="spice-select" data-row="' + rowIdx + '">' +
            spiceOptionsHtml() +
          '</select></span>' +
          '<span class="col-total">' + formatMoney(item.price) + '</span>' +
        '</div>';
        rowIdx++;
      }
    });

    html += '</div>';
    html += '<div class="pedido-total"><span>Total</span><strong>' + formatMoney(overallTotal) + '</strong></div>';
    html += '<div class="field"><label>Direcci\u00F3n de entrega</label><textarea id="pedidoDireccion" rows="2" placeholder="Calle, n\u00FAmero, referencia"></textarea></div>';
    html += '<button class="form-submit" type="button" id="pedidoWhatsapp">Enviar pedido por WhatsApp</button>';

    var oldConfirm = document.getElementById('pedidoConfirmacion');
    if (oldConfirm) oldConfirm.innerHTML = '';

    orderForm.innerHTML = html;
    window.__pedidoRows = rowIdx;
    document.getElementById('pedidoWhatsapp').addEventListener('click', sendWhatsApp);
  };

  buildForm();
})();
} catch(e) { console.error('PEDIDO:', e); }
