/* ---------- SEGUIMIENTO (tracking real desde localStorage) ---------- */
(function() {
  var segBtn = document.getElementById('segBtn');
  var segInput = document.getElementById('segInput');
  var segFill = document.getElementById('segFill');
  var segStops = document.querySelectorAll('.seg-stop');
  var segNote = document.getElementById('segNote');
  var segMessages = [
    'Hemos recibido tu pedido y lo estamos registrando.',
    'Tu pedido se est\u00E1 preparando fresco en este momento.',
    'Tu pedido va en camino, \u00A1ya casi llega!',
    'Tu pedido fue entregado. \u00A1Buen provecho! \uD83C\uDF36\uFE0F'
  ];
  if (!segBtn) return;

  var params = new URLSearchParams(window.location.search);
  var codigoParam = params.get('codigo');
  if (codigoParam) {
    segInput.value = codigoParam.toUpperCase();
    setTimeout(function() { segBtn.click(); }, 300);
  }

  function loadOrders() {
    try {
      var saved = localStorage.getItem('mrwuau_orders');
      if (saved) { var parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed; }
    } catch(e) {}
    return [];
  }

  segBtn.addEventListener('click', function() {
    var code = segInput.value.trim().toUpperCase();
    if (!code) {
      segNote.textContent = 'Ingresa un n\u00FAmero de pedido v\u00E1lido, por ejemplo WW-2026-0001.';
      segNote.classList.add('show');
      return;
    }

    var orders = loadOrders();
    var order = orders.find(function(o) { return o.id === code; });

    if (!order) {
      segStops.forEach(function(s) { s.classList.remove('active'); });
      if (segFill) segFill.style.width = '0%';
      segNote.textContent = 'No encontramos el pedido "' + code + '". Verifica el n\u00FAmero e intenta de nuevo.';
      segNote.classList.add('show');
      return;
    }

    var status = order.status || 0;
    segStops.forEach(function(s, i) {
      s.classList.toggle('active', i <= status);
    });
    if (segFill) segFill.style.width = (status / 3 * 90) + '%';
    segNote.textContent = 'Pedido ' + code + ': ' + (segMessages[status] || 'Estado desconocido.');
    segNote.classList.add('show');
  });

  segInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') segBtn.click();
  });
})();
