try {
/* ADD BTN — agrega al carrito */
document.querySelectorAll('.add-btn').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    var card = btn.closest('.prod-card');
    var nameEl = card && card.querySelector('.prod-body h3');
    var priceEl = card && card.querySelector('.price');
    var imgEl = card && card.querySelector('.prod-media img');
    var name = nameEl ? nameEl.textContent.trim() : 'Producto';
    var priceTxt = priceEl ? priceEl.textContent.replace(/[^0-9.,]/g,'').replace(',','.') : '0';
    var price = parseFloat(priceTxt) || 0;
    var img = imgEl ? imgEl.src : '';
    if (window.addToCart) {
      window.addToCart({name:name, price:price, img:img});
    } else {
      var cart = JSON.parse(localStorage.getItem('mrwuau_cart')||'[]');
      var ex = cart.find(function(c){return c.name===name;});
      if (ex) { ex.qty+=1; } else { cart.push({name:name, price:price, img:img, qty:1}); }
      localStorage.setItem('mrwuau_cart', JSON.stringify(cart));
    }
    btn.textContent = '✓'; btn.style.background = 'var(--orange)'; btn.style.color = '#fff'; btn.style.borderColor='var(--orange)';
    setTimeout(()=>{ btn.textContent='+'; btn.style.background=''; btn.style.color=''; btn.style.borderColor=''; }, 1200);
  });
});

/* 3D TILT ON PRODUCT CARDS */
document.querySelectorAll('.prod-card').forEach(card=>{
  card.addEventListener('mousemove', (e)=>{
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left)/r.width - 0.5;
    const y = (e.clientY - r.top)/r.height - 0.5;
    card.style.transform = `translate(-4px,-4px) rotateX(${y*-8}deg) rotateY(${x*8}deg)`;
  });
  card.addEventListener('mouseleave', ()=>{ card.style.transform = ''; });
});

/* COUNT-UP STATS */
const statEls = document.querySelectorAll('.stat b');
const statIO = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      const el = entry.target;
      const raw = el.textContent.trim();
      const prefix = raw.startsWith('+') ? '+' : '';
      const target = parseInt(raw.replace('+',''),10) || 0;
      let cur = 0;
      const step = Math.max(1, Math.ceil(target/24));
      const tick = ()=>{
        cur = Math.min(target, cur+step);
        el.textContent = prefix + cur;
        if(cur < target) requestAnimationFrame(tick);
      };
      tick();
      statIO.unobserve(el);
    }
  });
}, {threshold:0.6});
statEls.forEach(el=>statIO.observe(el));

/* DETAIL MODAL */
const prodCardEls = Array.from(document.querySelectorAll('.prod-card'));

const productsData = prodCardEls.map(c => {
  const attach = c.querySelector('.combo-attach');
  const priceEl = attach.querySelector('.combo-price');
  const priceMain = '$' + (priceEl.childNodes[0]?.textContent || '').replace('$', '').trim();
  const priceSmall = priceEl.querySelector('sup')?.textContent || '';
  const cta = attach.querySelector('.combo-cta');
  return {
    type: 'product',
    tag: c.querySelector('.prod-tag').textContent,
    name: c.querySelector('h3').textContent,
    comboName: attach.querySelector('.combo-name')?.textContent || '',
    weight: attach.querySelector('.combo-weight')?.textContent || '',
    priceMain: priceMain,
    priceSmall: priceSmall,
    priceData: cta?.getAttribute('data-price') || '',
    desc: attach.querySelector('p')?.textContent || '',
    list: Array.from(attach.querySelectorAll('.combo-list li')).map(li => li.textContent),
    img: (c.querySelector('.prod-media img')?.src) || ''
  };
});

let currentList = [];
let currentIdx = 0;

const detailOverlay = document.getElementById('detailOverlay');
const detailEyebrow = document.getElementById('detailEyebrow');
const detailName = document.getElementById('detailName');
const detailWeight = document.getElementById('detailWeight');
const detailPrice = document.getElementById('detailPrice');
const detailDesc = document.getElementById('detailDesc');
const detailList = document.getElementById('detailList');
const detailImg = document.getElementById('detailImg');
const detailAdd = document.getElementById('detailAdd');

function renderDetail(){
  const d = currentList[currentIdx];
  if (!d) return;
  detailEyebrow.textContent = d.tag || 'Producto';
  detailName.textContent = d.name;
  detailWeight.textContent = d.weight;
  detailPrice.innerHTML = d.priceMain + '<span data-style="font-size:1rem;">' + d.priceSmall + '</span>';
  detailDesc.textContent = d.desc;
  detailImg.src = d.img || '';
  detailImg.alt = d.name;
  detailList.innerHTML = '';
  d.list.forEach(t=>{
    const li = document.createElement('li');
    li.textContent = t;
    detailList.appendChild(li);
  });
  detailList.style.display = d.list.length ? 'block' : 'none';
  detailAdd.textContent = 'Agregar ' + d.name + ' al pedido';
}

function openDetail(list, idx){
  currentList = list; currentIdx = idx;
  renderDetail();
  detailOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeDetail(){
  detailOverlay.classList.remove('open');
  document.body.style.overflow = '';
}
function stepDetail(delta){
  currentIdx = (currentIdx + delta + currentList.length) % currentList.length;
  renderDetail();
}

prodCardEls.forEach((card,i)=>{
  card.addEventListener('click', (e)=>{
    if(e.target.closest('.combo-cta') || e.target.closest('.qty-wrap')) return;
    openDetail(productsData, i);
  });
});

document.getElementById('detailClose').addEventListener('click', closeDetail);
document.getElementById('detailPrev').addEventListener('click', ()=>stepDetail(-1));
document.getElementById('detailNext').addEventListener('click', ()=>stepDetail(1));
detailOverlay.addEventListener('click', (e)=>{ if(e.target === detailOverlay) closeDetail(); });
document.addEventListener('keydown', (e)=>{
  if(!detailOverlay.classList.contains('open')) return;
  if(e.key === 'Escape') closeDetail();
  if(e.key === 'ArrowRight') stepDetail(1);
  if(e.key === 'ArrowLeft') stepDetail(-1);
});

/* HELPERS */
const parsePrice = (main, small) => {
  const cents = (small||'').replace(/[^0-9]/g,'').padEnd(2,'0').slice(0,2);
  const whole = (main||'').replace(/[^0-9]/g,'');
  return parseFloat(whole + '.' + cents) || 0;
};

/* QTY + CONFIRM — reemplaza combo-cta */
const formatPrice = n => {
  const whole = Math.floor(n);
  const cents = Math.round((n - whole) * 100);
  return '$' + whole + '<sup>,' + String(cents).padStart(2,'0') + '</sup>';
};

document.querySelectorAll('.prod-card .combo-cta').forEach((btn,i)=>{
  const attach = btn.closest('.combo-attach');
  if(!attach) return;

  /* create qty-wrap once per card */
  let wrap = attach.querySelector('.qty-wrap');
  if(!wrap){
    wrap = document.createElement('div');
    wrap.className = 'qty-wrap';
    wrap.style.display = 'none';
    wrap.innerHTML =
      '<div class="qty-selector">' +
        '<button class="qty-minus">−</button>' +
        '<span class="qty-num">1</span>' +
        '<button class="qty-plus">+</button>' +
      '</div>' +
      '<div class="qty-total"></div>' +
      '<button class="confirm-cta">Confirmar pedido</button>';
    attach.appendChild(wrap);

    const minus = wrap.querySelector('.qty-minus');
    const plus = wrap.querySelector('.qty-plus');
    const numEl = wrap.querySelector('.qty-num');
    const totalEl = wrap.querySelector('.qty-total');
    const confirmBtn = wrap.querySelector('.confirm-cta');
    const priceVal = parseFloat(btn.getAttribute('data-price')?.replace(',','.')) || 0;

    const updateQty = ()=>{
      const q = parseInt(numEl.textContent,10) || 1;
      const t = q * priceVal;
      totalEl.innerHTML = 'Total: ' + formatPrice(t);
    };

    minus.addEventListener('click', (e)=>{
      e.stopPropagation();
      let q = parseInt(numEl.textContent,10) || 1;
      if(q > 1) q--;
      numEl.textContent = q;
      updateQty();
    });

    plus.addEventListener('click', (e)=>{
      e.stopPropagation();
      let q = parseInt(numEl.textContent,10) || 1;
      if(q < 99) q++;
      numEl.textContent = q;
      updateQty();
    });

    confirmBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const q = parseInt(numEl.textContent,10) || 1;
      const d = productsData[i];
      if (!d) return;
      /* Establecer cantidad directamente, no aditiva */
      if (window.__cart) {
        var ex = window.__cart.find(function(c) { return c.name === d.name; });
        if (ex) { ex.qty = q; }
        else { window.__cart.push({name:d.name, price: priceVal, img: d.img, qty: q}); }
        var CART_KEY = 'mrwuau_cart';
        try { localStorage.setItem(CART_KEY, JSON.stringify(window.__cart)); } catch(e) {}
        window.renderCart && window.renderCart();
      } else {
        for(var k=0; k<q; k++){ if (window.addToCart) window.addToCart({name:d.name, price: priceVal, img: d.img}); }
      }
      numEl.textContent = '1';
      updateQty();
      btn.style.display = '';
      wrap.style.display = 'none';
      btn.textContent = '✓ Pedido';
      setTimeout(()=>{ btn.textContent = 'Pedir'; }, 1500);
    });

    /* first show: sync total */
    updateQty();
  }

  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    btn.style.display = 'none';
    const numEl = wrap.querySelector('.qty-num');
    numEl.textContent = '1';
    const totalEl = wrap.querySelector('.qty-total');
    const priceVal = parseFloat(btn.getAttribute('data-price')?.replace(',','.')) || 0;
    totalEl.innerHTML = 'Total: ' + formatPrice(priceVal);
    wrap.style.display = 'block';
  });
});

/* DETAIL ADD TO CART */
detailAdd.addEventListener('click', ()=>{
  const d = currentList[currentIdx];
  if (window.addToCart) window.addToCart({name:d.name, price:parsePrice(d.priceMain, d.priceSmall), img:d.img});
  detailAdd.textContent = '✓ Agregado';
  setTimeout(()=>{ renderDetail(); }, 1200);
});
} catch(e) { console.error('CATALOGO:', e); }
