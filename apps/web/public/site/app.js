/* REVEAL ON SCROLL */
try { (function() {
  var els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  var io = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  els.forEach(function(el) { io.observe(el); });
})(); } catch(e) { console.error('REVEAL:', e); }

/* CAROUSEL */
try { (function() {
  var track = document.getElementById('carTrack');
  var prevBtn = document.getElementById('carPrev');
  var nextBtn = document.getElementById('carNext');
  var dotsWrap = document.getElementById('carDots');
  if (!track || !prevBtn || !nextBtn) return;
  var items = Array.from(track.children);
  if (!items.length) return;
  function visibleCount() {
    return window.innerWidth < 620 ? 2 : (window.innerWidth < 980 ? 3 : 5);
  }
  var carIndex = 0;
  var autoTimer;
  function itemStep() {
    var item = items[0];
    var style = getComputedStyle(track);
    var gap = parseFloat(style.gap) || 26;
    return item.getBoundingClientRect().width + gap;
  }
  function maxIndex() { return Math.max(0, items.length - visibleCount()); }
  function renderDots() {
    dotsWrap.innerHTML = '';
    var total = maxIndex() + 1;
    for (var i = 0; i < total; i++) {
      var d = document.createElement('div');
      d.className = 'car-dot' + (i === carIndex ? ' active' : '');
      dotsWrap.appendChild(d);
    }
  }
  function goTo(i) {
    carIndex = Math.max(0, Math.min(maxIndex(), i));
    track.style.transform = 'translateX(' + (-carIndex * itemStep()) + 'px)';
    renderDots();
  }
  prevBtn.addEventListener('click', function() { goTo(carIndex - 1); resetAuto(); });
  nextBtn.addEventListener('click', function() { goTo(carIndex >= maxIndex() ? 0 : carIndex + 1); resetAuto(); });
  items.forEach(function(it) {
    it.addEventListener('click', function() {
      items.forEach(function(x) { x.classList.remove('active'); });
      it.classList.add('active');
      var target = it.dataset.target;
      if (target) window.location.href = target;
    });
  });
  function resetAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(function() { goTo(carIndex >= maxIndex() ? 0 : carIndex + 1); }, 3800);
  }
  window.addEventListener('resize', function() { goTo(carIndex); });
  goTo(0);
  resetAuto();
  var carouselSection = document.getElementById('menu-completo');
  if (carouselSection) {
    carouselSection.addEventListener('mouseenter', function() { clearInterval(autoTimer); });
    carouselSection.addEventListener('mouseleave', resetAuto);
  }
})(); } catch(e) { console.error('CAROUSEL:', e); }

/* FLOATING ORDER BUTTON */
try { (function() {
  var floatOrder = document.getElementById('floatOrder');
  if (!floatOrder) return;
  window.addEventListener('scroll', function() {
    var show = window.scrollY > 700;
    floatOrder.classList.toggle('show', show);
  });
})(); } catch(e) { console.error('FLOAT:', e); }

/* ===== SHARED LOGIN MODAL ===== */
(function() {
  var eventsReady = false;
  var currentRole = 'Afiliado';

  function initLogin() {
    if (eventsReady) return;
    try {
      if (!document.getElementById('loginOverlay')) {
        var html = '' +
          '<div class="login-overlay" id="loginOverlay">' +
            '<div class="login-card">' +
              '<button class="login-close" id="loginClose">✕</button>' +
              '<img src="' + '../assets/pictures/rotulo.png" alt="Mr. WuauWuau!" data-style="max-width:75%;display:block;margin:0 auto 4px;">' +
              '<h3>Ingreso</h3>' +
              '<p class="login-sub">Acceso exclusivo para afiliados, colaboradores y distribuidores.</p>' +
              '<div class="login-tabs">' +
                '<button class="login-tab active" data-role="Afiliado">Afiliados</button>' +
                '<button class="login-tab" data-role="Colaborador">Colaboradores</button>' +
                '<button class="login-tab" data-role="Distribuidor">Distribuidores</button>' +
              '</div>' +
              '<div class="field"><label>Correo</label><input type="email" id="loginEmail" placeholder="tucorreo@ejemplo.com"></div>' +
              '<div class="field"><label>Contraseña</label><input type="password" id="loginPass" placeholder="••••••••"></div>' +
              '<button class="form-submit" id="loginSubmit" type="button">Ingresar</button>' +
              '<div class="login-msg" id="loginMsg"></div>' +
            '</div>' +
          '</div>';
        document.body.insertAdjacentHTML('beforeend', html);
      }

      var overlay = document.getElementById('loginOverlay');
      var closeBtn = document.getElementById('loginClose');
      var submitBtn = document.getElementById('loginSubmit');
      var msgEl = document.getElementById('loginMsg');

      if (closeBtn) closeBtn.addEventListener('click', window.closeLogin);
      if (overlay) overlay.addEventListener('click', function(e) { if (e.target === overlay) window.closeLogin(); });

      var tabs = document.querySelectorAll('.login-tab');
      for (var i = 0; i < tabs.length; i++) {
        (function(tab) {
          tab.addEventListener('click', function() {
            for (var j = 0; j < tabs.length; j++) tabs[j].classList.remove('active');
            tab.classList.add('active');
            currentRole = tab.getAttribute('data-role');
            if (msgEl) { msgEl.classList.remove('show'); msgEl.textContent = ''; }
          });
        })(tabs[i]);
      }

      if (submitBtn) {
        submitBtn.addEventListener('click', function() {
          var root = window.navbarRoot || '';
          if (currentRole === 'Colaborador') {
            window.location.href = '../portales/portal-colaborador.html';
          } else {
            window.location.href = '../portales/portal-afiliado.html';
          }
        });
      }

      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') window.closeLogin();
        if (e.key === 'Enter') {
          var o = document.getElementById('loginOverlay');
          if (o && o.classList.contains('open')) {
            var s = document.getElementById('loginSubmit');
            if (s) s.click();
          }
        }
      });

      eventsReady = true;
    } catch(e) { console.error('LOGIN SETUP:', e); }
  }

  window.openLogin = function openLogin() {
    initLogin();
    var overlay = document.getElementById('loginOverlay');
    if (overlay) { overlay.classList.add('open'); var msg = document.getElementById('loginMsg'); if (msg) msg.classList.remove('show'); }
  };
  window.closeLogin = function closeLogin() {
    var overlay = document.getElementById('loginOverlay');
    if (overlay) overlay.classList.remove('open');
  };

  try {
    initLogin();
    var loginBtn = document.getElementById('loginBtn');
    if (loginBtn) loginBtn.addEventListener('click', function() {
      window.location.href = (window.navbarRoot || '') + '../portales/index.html';
    });
  } catch(e) { console.error('LOGIN INIT:', e); }
})();

/* ===== SHARED CART DRAWER ===== */
try { (function() {
  if (document.getElementById('cartDrawer')) return;
  var html = '' +
    '<div class="cart-scrim" id="cartScrim"></div>' +
    '<div class="cart-drawer" id="cartDrawer">' +
      '<div class="cart-head">' +
        '<h3>Tu carrito</h3>' +
        '<button class="cart-close" id="cartClose">✕</button>' +
      '</div>' +
      '<div class="cart-items" id="cartItems">' +
        '<div class="cart-empty">Tu carrito está vacío. ¡Agrega algún combo delicioso! 🌶️</div>' +
      '</div>' +
      '<div class="cart-foot">' +
        '<div class="cart-total"><span>Total</span><b id="cartTotal">$0,00</b></div>' +
        '<button class="cart-checkout" id="cartCheckout">Finalizar pedido</button>' +
        '<button class="cart-clear" id="cartClear">Vaciar carrito</button>' +
      '</div>' +
    '</div>';
  document.body.insertAdjacentHTML('beforeend', html);

  window.__cart = window.__cart || [];

  /* localStorage persistence */
  var CART_KEY = 'mrwuau_cart';
  try {
    var saved = localStorage.getItem(CART_KEY);
    if (saved) { var parsed = JSON.parse(saved); if (Array.isArray(parsed)) window.__cart = parsed; }
  } catch(e) {}

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(window.__cart)); } catch(e) {}
  }

  var cartDrawer = document.getElementById('cartDrawer');
  var cartScrim = document.getElementById('cartScrim');
  var cartItemsEl = document.getElementById('cartItems');
  var cartTotalEl = document.getElementById('cartTotal');
  var cartBadge = document.getElementById('cartBadge');

  window.openCart = function() {
    if (cartDrawer) cartDrawer.classList.add('open');
    if (cartScrim) cartScrim.classList.add('show');
  };
  window.closeCart = function() {
    if (cartDrawer) cartDrawer.classList.remove('open');
    if (cartScrim) cartScrim.classList.remove('show');
  };
  window.addToCart = function(item) {
    var existing = window.__cart.find(function(c) { return c.name === item.name; });
    if (existing) { existing.qty += 1; } else { window.__cart.push({ name: item.name, price: item.price, img: item.img || '', qty: 1 }); }
    renderCart();
    saveCart();
  };

  function changeQty(name, delta) {
    var line = window.__cart.find(function(c) { return c.name === name; });
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) window.__cart = window.__cart.filter(function(c) { return c.name !== name; });
    renderCart();
    saveCart();
  }
  function removeItem(name) { window.__cart = window.__cart.filter(function(c) { return c.name !== name; }); renderCart(); saveCart(); }

  function renderCart() {
    var count = window.__cart.reduce(function(s, c) { return s + c.qty; }, 0);
    if (cartBadge) cartBadge.textContent = count;
    if (!cartItemsEl || !cartTotalEl) return;
    if (window.__cart.length === 0) {
      cartItemsEl.innerHTML = '<div class="cart-empty">Tu carrito está vacío. ¡Agrega algún combo delicioso! 🌶️</div>';
      cartTotalEl.textContent = '$0,00';
      return;
    }
    cartItemsEl.innerHTML = '';
    var total = 0;
    window.__cart.forEach(function(item) {
      total += item.price * item.qty;
      var line = document.createElement('div');
      line.className = 'cart-line';
      line.innerHTML = '' +
        '<img src="' + (item.img || '') + '" alt="' + item.name + '">' +
        '<div class="cart-line-info">' +
          '<h4>' + item.name + '</h4>' +
          '<span>' + formatMoney(item.price) + '</span>' +
          '<div class="cart-qty">' +
            '<button data-act="minus">–</button>' +
            '<span>' + item.qty + '</span>' +
            '<button data-act="plus">+</button>' +
          '</div>' +
          '<button class="cart-remove" data-act="remove">Quitar</button>' +
        '</div>';
      line.querySelector('[data-act="minus"]').addEventListener('click', function() { changeQty(item.name, -1); });
      line.querySelector('[data-act="plus"]').addEventListener('click', function() { changeQty(item.name, 1); });
      line.querySelector('[data-act="remove"]').addEventListener('click', function() { removeItem(item.name); });
      cartItemsEl.appendChild(line);
    });
    cartTotalEl.textContent = formatMoney(total);
  }

  function formatMoney(n) { return '$' + (n || 0).toFixed(2).replace('.', ','); }

  var cartBtn = document.getElementById('cartBtn');
  if (cartBtn) cartBtn.addEventListener('click', window.openCart);
  var cartClose = document.getElementById('cartClose');
  if (cartClose) cartClose.addEventListener('click', window.closeCart);
  if (cartScrim) cartScrim.addEventListener('click', window.closeCart);
  var cartClear = document.getElementById('cartClear');
  if (cartClear) cartClear.addEventListener('click', function() { window.__cart = []; renderCart(); saveCart(); });
  var cartCheckout = document.getElementById('cartCheckout');
  if (cartCheckout) {
    cartCheckout.addEventListener('click', function() {
      window.closeCart();
      var root = window.navbarRoot || '';
      window.location.href = 'seguimiento.html#pedido';
    });
  }

  window.renderCart = renderCart;
  renderCart();
})(); } catch(e) { console.error('CART:', e); }
