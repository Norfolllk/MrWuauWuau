/* Unified Navbar Builder */
(function() {
  var root = window.navbarRoot || '';
  var extraActions = window.navbarExtraActions || '';
  var current = window.location.pathname.split('/').pop();

  function link(href, label) {
    var clean = current.split('#')[0];
    return '<a href="' + root + href + '"' + (clean === href.split('/').pop().split('#')[0] ? ' class="active"' : '') + '>' + label + '</a>';
  }

  function ddLinkGroup(label, items) {
    var out = '<li class="nav-dropdown-mob"><span class="dd-trigger">' + label + ' <i>▾</i></span><div class="dd-sub">';
    items.forEach(function(i) { out += link(i[0], i[1]); });
    out += '</div></li>';
    return out;
  }

  if (typeof CSSStyleSheet !== "undefined" && "adoptedStyleSheets" in document) {
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(
    '.nav-dropdown{position:relative;}' +
    '.nav-dropdown>a{padding-right:18px!important;}' +
    '.nav-dropdown>a::after{content:"▾"!important;position:absolute!important;right:0!important;top:6px!important;font-size:10px!important;width:auto!important;height:auto!important;background:none!important;}' +
    '.nav-dropdown:hover .dd-menu,.nav-dropdown .dd-menu:hover{opacity:1;visibility:visible;transform:translateY(0);}' +
    '.dd-menu{position:absolute;top:100%;left:-10px;background:#fff9f0;border:2px solid #0B4E48;border-radius:12px;padding:8px 0;min-width:210px;opacity:0;visibility:hidden;transform:translateY(-6px);transition:all .25s;z-index:999;box-shadow:0 8px 24px rgba(0,0,0,0.12);}' +
    '.dd-menu a{display:block!important;padding:10px 20px!important;color:#3F5A54!important;text-decoration:none!important;font-weight:600!important;font-size:.88rem!important;}' +
    '.dd-menu a::after{display:none!important;}' +
    '.dd-menu a:hover{background:#DFF2E6!important;color:#0B4E48!important;}' +
    '.nav-dropdown-mob .dd-trigger{display:block;padding:10px 0;color:#3F5A54;text-decoration:none;font-weight:600;font-size:.95rem;border-bottom:1px solid rgba(11,38,34,0.08);cursor:pointer;}' +
    '.nav-dropdown-mob .dd-trigger i{font-size:10px;margin-left:4px;transition:transform .2s;display:inline-block;}' +
    '.nav-dropdown-mob.open .dd-trigger i{transform:rotate(180deg);}' +
    '.nav-dropdown-mob .dd-sub{max-height:0;overflow:hidden;transition:max-height .3s;padding-left:12px;}' +
    '.nav-dropdown-mob.open .dd-sub{max-height:300px;}' +
    '.nav-dropdown-mob .dd-sub a{font-size:.85rem!important;padding:6px 0!important;border-bottom:1px solid rgba(11,38,34,0.04)!important;}'
    );
    document.adoptedStyleSheets = [].concat(document.adoptedStyleSheets || [], sheet);
  }

  var mobileDD = [
    'Inicio', [['index.html', 'Inicio']],
    'Catálogo', [['catalogo.html', 'Nuestros productos estrella'], ['catalogo.html#extras', 'Extras']],
    'Pedido', [['agendar_servicio.html', 'Solicitud de pedido'], ['seguimiento.html#seguimiento', 'Seguimiento']],
    'Sobre nosotros', [['nosotros.html', 'Sobre nosotros'], ['galeria.html', 'Nuestras historias'], ['contacto.html', 'Contáctenos']]
  ];
  var mobHtml = '<div class="scrim" id="scrim"></div><nav class="mobile-menu" id="mobileMenu"><button class="mobile-close" id="mobileClose">✕</button>';
  for (var i = 0; i < mobileDD.length; i += 2) {
    var lbl = mobileDD[i];
    var items = mobileDD[i + 1];
    mobHtml += '<li class="nav-dropdown-mob"><span class="dd-trigger">' + lbl + ' <i>▾</i></span><div class="dd-sub">';
    items.forEach(function(it) { mobHtml += link(it[0], it[1]); });
    mobHtml += '</div></li>';
  }
  mobHtml += '<li class="nav-dropdown-mob"><span class="dd-trigger">Ingreso <i>▾</i></span><div class="dd-sub">' +
    '<a href="#" onclick="window.openLogin()">Afiliados</a>' +
    '<a href="' + root + '../portales/">Colaboradores</a>' +
    '<a href="#" onclick="window.openLogin()">Distribuidores</a>' +
    '</div></li>' +
    '<hr style="border:none;border-top:1px solid rgba(11,38,34,0.12);width:100%;margin:4px 0;">' +
    link('seguimiento.html#pedido', '🛒 Carrito de compras') +
    '</nav>';

  var desktopNav =
    '<header>' +
      '<nav class="wrap">' +
        '<a href="' + root + 'index.html" class="brand">' +
          '<div class="brand-badge"><img src="' + root + '../assets/pictures/logo-final.png" alt="Mr. WuauWuau"></div>' +
          '<img src="' + root + '../assets/pictures/rotulo.png" alt="Mr. WuauWuau!" class="brand-rotulo">' +
        '</a>' +
        '<ul class="navlinks">' +
          '<li>' + link('index.html', 'Inicio') + '</li>' +
          '<li class="nav-dropdown">' +
            link('catalogo.html', 'Catálogo') +
            '<div class="dd-menu">' +
              link('catalogo.html', 'Nuestros productos estrella') +
              link('catalogo.html#extras', 'Extras') +
            '</div>' +
          '</li>' +
          '<li class="nav-dropdown">' +
            '<a href="#">Pedido</a>' +
            '<div class="dd-menu">' +
              link('agendar_servicio.html', 'Solicitud de pedido') +
              link('seguimiento.html#seguimiento', 'Seguimiento') +
            '</div>' +
          '</li>' +
          '<li class="nav-dropdown">' +
            '<a href="#">Sobre nosotros</a>' +
            '<div class="dd-menu">' +
              link('nosotros.html', 'Sobre nosotros') +
              link('galeria.html', 'Nuestras historias') +
              link('contacto.html', 'Contáctenos') +
            '</div>' +
          '</li>' +
          '<li class="nav-dropdown">' +
            '<a href="#">Ingreso</a>' +
            '<div class="dd-menu">' +
              '<a href="#" onclick="window.openLogin()">Afiliados</a>' +
              '<a href="' + root + '../portales/">Colaboradores</a>' +
              '<a href="#" onclick="window.openLogin()">Distribuidores</a>' +
            '</div>' +
          '</li>' +
        '</ul>' +
        '<div class="nav-actions">' +
          extraActions +
          '<a href="' + root + 'seguimiento.html#pedido" class="nav-cta">Pedir ahora</a>' +
          '<button class="burger" id="burgerBtn"><span></span><span></span><span></span></button>' +
        '</div>' +
      '</nav>' +
    '</header>';

  var scripts = document.getElementsByTagName('script');
  var thisScript = scripts[scripts.length - 1];
  thisScript.insertAdjacentHTML('beforebegin', mobHtml + desktopNav);

  (function() {
    var burger = document.getElementById('burgerBtn');
    var mobileMenu = document.getElementById('mobileMenu');
    var mobileClose = document.getElementById('mobileClose');
    var scrim = document.getElementById('scrim');
    if (!burger) return;
    function openMenu() { mobileMenu.classList.add('open'); scrim.classList.add('show'); }
    function closeMenu() { mobileMenu.classList.remove('open'); scrim.classList.remove('show'); }
    burger.addEventListener('click', openMenu);
    mobileClose.addEventListener('click', closeMenu);
    scrim.addEventListener('click', closeMenu);
    mobileMenu.querySelectorAll('a').forEach(function(a) { a.addEventListener('click', closeMenu); });
    /* dropdown toggle for mobile */
    mobileMenu.querySelectorAll('.dd-trigger').forEach(function(t) {
      t.addEventListener('click', function() {
        this.parentElement.classList.toggle('open');
      });
    });
  })();
})();
