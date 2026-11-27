/* =====================================================================
   Mr. WuauWuau · tienda-core.js
   Núcleo compartido: config, menú, carrito (localStorage), precios,
   API, drawer, toasts y render de tarjetas. Sin dependencias.
   ===================================================================== */
(function (global) {
  "use strict";

  const WW = {};
  const docEl = document.documentElement;
  WW.root = docEl.dataset.root || "";

  // ----- API base -----
  WW.apiBase = (function () {
    const guardado = localStorage.getItem("ww_api_base");
    if (guardado) return guardado.replace(/\/+$/, "");

    // Si la página la sirve la propia API (cualquier puerto), usa el mismo origen.
    // Si la sirve un servidor estático típico, apunta al backend local.
    const puertosEstaticos = ["8080", "8000", "5500", "8125"];
    if (puertosEstaticos.includes(location.port)) return "http://localhost:3000/api/v1";
    return "/api/v1";
  })();

  // ----- Helpers -----
  WW.money = (n) => "$" + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);

  WW.esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

  WW.img = (file) => (file ? WW.root + "assets/img/" + file : "");
  WW.link = (path) => (WW.root || "./") + path;
  WW.qs = (sel, ctx) => (ctx || document).querySelector(sel);
  WW.qsa = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  WW.fecha = (iso) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString("es-EC", {
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  // ----- HTTP -----
  async function getJSON(url, opts = {}) {
    const res = await fetch(url, {
      ...opts,
      headers: { Accept: "application/json", ...(opts.headers || {}) },
    });
    if (!res.ok) {
      let detail = "";
      try {
        const j = await res.json();
        detail = j?.error?.message || j?.message || "";
      } catch {
        /* body no JSON */
      }
      throw new Error(detail || `Error HTTP ${res.status}`);
    }
    const j = await res.json();
    return j && Object.prototype.hasOwnProperty.call(j, "data") ? j.data : j;
  }

  WW.api = {
    get: (path) => getJSON(WW.apiBase + path),
    post: (path, body) =>
      getJSON(WW.apiBase + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body || {}),
      }),
    patch: (path, body) =>
      getJSON(WW.apiBase + path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body || {}),
      }),
  };

  // ----- Datos -----
  let menuCache = null;
  let configCache = null;

  WW.loadMenu = async () => {
    if (menuCache) return menuCache;
    try {
      menuCache = await WW.api.get("/tienda/menu");
    } catch {
      menuCache = await getJSON(WW.root + "data/menu.json");
    }
    WW.menu = menuCache;
    return menuCache;
  };

  WW.loadConfig = async () => {
    if (configCache) return configCache;
    try {
      configCache = await WW.api.get("/tienda/config");
    } catch {
      const menu = await WW.loadMenu();
      configCache = {
        moneda: menu.meta?.moneda || "USD",
        whatsapp: menu.meta?.whatsapp || "593985363375",
        whatsappDisplay: menu.meta?.whatsappDisplay || "098 536 3375",
        instagram: menu.meta?.instagram || "marycruz.hidalgo",
        horario: menu.meta?.horario || "Lun a Dom · 10h00 a 20h00",
        pasarela: { provider: "mock", habilitada: true },
        banco: {
          banco: "Banco Pichincha",
          tipo: "Cuenta de ahorros",
          cuenta: "0000000000",
          titular: "Mr. WuauWuau",
          identificacion: "0000000000",
          nota: "Datos de ejemplo: configura BANK_* en backend/.env",
        },
        zonas: menu.delivery || [],
        estados: [
          "pendiente_confirmacion", "pendiente_pago", "pendiente_comprobante",
          "comprobante_enviado", "pagado", "en_preparacion", "en_camino",
          "entregado", "cancelado",
        ],
      };
    }
    WW.config = configCache;
    return configCache;
  };

  // ----- Precios (espejo de backend/modules/tienda/tienda.pricing.js) -----
  WW.pricing = {
    line(linea, menu) {
      const producto = (menu.products || []).find((p) => p.id === linea.id);
      if (!producto) return null;
      const picor =
        (menu.picor || []).find((p) => p.id === (linea.picor || "sin")) ||
        { id: "sin", label: "Sin picor", precio: 0 };
      const extras = (linea.extras || [])
        .map((id) => (menu.extras || []).find((e) => e.id === id))
        .filter(Boolean);
      const unitario =
        producto.precio + picor.precio + extras.reduce((s, e) => s + e.precio, 0);
      return {
        ...linea,
        producto,
        nombre: producto.nombre,
        img: producto.img,
        picorLabel: picor.label,
        extrasLabel: extras.map((e) => e.label),
        precioUnitario: Math.round(unitario * 100) / 100,
        subtotal: Math.round(unitario * linea.qty * 100) / 100,
      };
    },

    totals(lineas, menu, zonaId) {
      const items = lineas.map((l) => WW.pricing.line(l, menu)).filter(Boolean);
      const subtotal = Math.round(items.reduce((s, i) => s + i.subtotal, 0) * 100) / 100;
      const zona =
        (menu.delivery || []).find((z) => z.id === (zonaId || "retiro")) ||
        { id: "retiro", label: "Retiro en tienda", precio: 0 };
      const envio = Math.round(Number(zona.precio || 0) * 100) / 100;
      return {
        items,
        subtotal,
        envio,
        total: Math.round((subtotal + envio) * 100) / 100,
        unidades: items.reduce((s, i) => s + i.qty, 0),
        zona,
      };
    },
  };

  // ----- Carrito -----
  const CART_KEY = "ww_cart_v1";

  function lineKey(l) {
    return [l.id, l.picor || "sin", (l.extras || []).slice().sort().join(","), (l.nota || "").trim()].join("|");
  }

  WW.cart = {
    key: lineKey,
    read() {
      try {
        return JSON.parse(localStorage.getItem(CART_KEY) || "[]").filter(Boolean);
      } catch {
        return [];
      }
    },
    write(lineas) {
      localStorage.setItem(CART_KEY, JSON.stringify(lineas));
      WW.refreshBadge();
      WW.renderDrawer();
      document.dispatchEvent(new CustomEvent("ww:cart", { detail: lineas }));
    },
    add(linea) {
      const lineas = WW.cart.read();
      const k = lineKey(linea);
      const existente = lineas.find((l) => lineKey(l) === k);
      const qty = Math.max(1, Math.min(50, Number(linea.qty) || 1));
      if (existente) existente.qty = Math.min(50, existente.qty + qty);
      else lineas.push({ ...linea, qty });
      WW.cart.write(lineas);
    },
    setQty(k, qty) {
      WW.cart.write(
        WW.cart.read().map((l) =>
          lineKey(l) === k ? { ...l, qty: Math.max(1, Math.min(50, Number(qty) || 1)) } : l
        )
      );
    },
    remove(k) {
      WW.cart.write(WW.cart.read().filter((l) => lineKey(l) !== k));
    },
    clear() {
      WW.cart.write([]);
    },
    count() {
      return WW.cart.read().reduce((s, l) => s + (Number(l.qty) || 0), 0);
    },
  };

  // ----- Toasts -----
  function ensureToastStack() {
    let stack = document.getElementById("ww-toasts");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "ww-toasts";
      stack.className = "toast-stack";
      document.body.appendChild(stack);
    }
    return stack;
  }

  WW.toast = (mensaje, tipo = "ok") => {
    const stack = ensureToastStack();
    const el = document.createElement("div");
    el.className = `toast toast--${tipo}`;
    el.textContent = mensaje;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity .25s";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  };

  // ----- Tarjetas de producto -----
  WW.catLabel = (menu, id) => {
    const c = (menu.categories || []).find((x) => x.id === id);
    return c ? c.name : id;
  };

  WW.productCard = (p, menu) => `
    <article class="product-card" data-product="${WW.esc(p.id)}">
      <div class="product-card__media">
        <img src="${WW.img(p.img)}" alt="${WW.esc(p.nombre)}" loading="lazy">
        <span class="tag-pill">${WW.esc(WW.catLabel(menu, p.categoria))}</span>
        ${p.logo ? `<img class="product-card__logo" src="${WW.img(p.logo)}" alt="${WW.esc(p.nombre)}">` : ""}
      </div>
      <div class="product-card__body">
        <h3>${WW.esc(p.nombre)}</h3>
        <p>${WW.esc(p.descripcion)}</p>
        <div class="product-card__price">${p.desde ? "<small>desde</small>" : ""}${WW.money(p.precio)}</div>
        <div class="product-card__actions">
          <button class="btn btn--glass btn--sm" data-action="customize" data-id="${WW.esc(p.id)}">Personalizar</button>
          <button class="btn btn--primary btn--sm" data-action="add" data-id="${WW.esc(p.id)}">Agregar</button>
        </div>
      </div>
    </article>`;

  // ----- Drawer -----
  WW.mountDrawer = () => {
    if (document.getElementById("ww-drawer")) return;
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="drawer-backdrop" id="ww-drawer-backdrop"></div>
      <aside class="drawer" id="ww-drawer" aria-label="Carrito de compras">
        <div class="drawer__head">
          <h3>Tu carrito</h3>
          <button class="drawer__close" type="button" data-drawer-close aria-label="Cerrar carrito">✕</button>
        </div>
        <div class="drawer__body" id="ww-drawer-body"></div>
        <div class="drawer__foot">
          <div class="summary__row"><span>Subtotal</span><b id="ww-drawer-subtotal">$0.00</b></div>
          <a class="btn btn--primary btn--block" href="${WW.link("carrito/")}">Ir a pagar</a>
          <a class="btn btn--ghost btn--block btn--sm" href="${WW.link("catalogo/")}">Seguir pidiendo</a>
        </div>
      </aside>`
    );

    const abrir = () => {
      document.getElementById("ww-drawer").classList.add("is-open");
      document.getElementById("ww-drawer-backdrop").classList.add("is-open");
      WW.renderDrawer();
    };
    const cerrar = () => {
      document.getElementById("ww-drawer").classList.remove("is-open");
      document.getElementById("ww-drawer-backdrop").classList.remove("is-open");
    };
    WW.openDrawer = abrir;
    WW.closeDrawer = cerrar;

    document.querySelectorAll("[data-drawer-close]").forEach((b) => b.addEventListener("click", cerrar));
    document.getElementById("ww-drawer-backdrop").addEventListener("click", cerrar);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") cerrar();
    });
    WW.qsa("[data-open-cart]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); abrir(); }));
  };

  WW.renderDrawer = async () => {
    const body = document.getElementById("ww-drawer-body");
    if (!body) return;
    const menu = WW.menu || (await WW.loadMenu().catch(() => null));
    if (!menu) return;
    const lineas = WW.cart.read();
    const subtotalEl = document.getElementById("ww-drawer-subtotal");

    if (!lineas.length) {
      body.innerHTML =
        '<div class="drawer__empty">Tu carrito está vacío.<br><br><a class="btn btn--glass btn--sm" href="' +
        WW.link("catalogo/") +
        '">Ver catálogo</a></div>';
      if (subtotalEl) subtotalEl.textContent = "$0.00";
      return;
    }

    const totales = WW.pricing.totals(lineas, menu, "retiro");
    body.innerHTML = totales.items
      .map((i) => {
        const k = WW.esc(WW.cart.key(i));
        const meta = [i.picorLabel, ...(i.extrasLabel || [])].filter(Boolean).join(" · ");
        return `
        <div class="cart-line">
          <img src="${WW.img(i.img)}" alt="${WW.esc(i.nombre)}">
          <div class="cart-line__info">
            <strong>${WW.esc(i.nombre)}</strong>
            <span>${WW.esc(meta || "Sin extras")}</span>
            <div class="qty">
              <button type="button" data-cart-qty="-1" data-key="${k}" aria-label="Quitar uno">−</button>
              <span>${i.qty}</span>
              <button type="button" data-cart-qty="1" data-key="${k}" aria-label="Agregar uno">+</button>
            </div>
          </div>
          <div class="cart-line__right">
            <b>${WW.money(i.subtotal)}</b>
            <button type="button" class="link-danger" data-cart-remove data-key="${k}">Quitar</button>
          </div>
        </div>`;
      })
      .join("");
    if (subtotalEl) subtotalEl.textContent = WW.money(totales.subtotal);
  };

  WW.refreshBadge = () => {
    const n = WW.cart.count();
    WW.qsa("[data-cart-count]").forEach((el) => {
      el.textContent = String(n);
      el.classList.toggle("hidden", n === 0);
    });
  };

  // ----- Header + eventos globales -----
  WW.initHeader = () => {
    const toggle = WW.qs(".nav-toggle");
    const nav = WW.qs(".ww-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        nav.classList.toggle("is-open");
        toggle.classList.toggle("is-open");
      });
    }

    const ruta = location.pathname.replace(/\/+$/, "");
    WW.qsa(".ww-nav a").forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (!href || href.startsWith("#")) return;
      const destino = new URL(href, location.href).pathname.replace(/\/+$/, "");
      if (destino && ruta.endsWith(destino)) a.classList.add("is-active");
    });
  };

  function manejarClicks(e) {
    const add = e.target.closest('[data-action="add"]');
    if (add) {
      const id = add.getAttribute("data-id");
      WW.cart.add({ id, qty: 1, picor: "sin", extras: [], nota: "" });
      WW.toast("Agregado al carrito");
      return;
    }

    const custom = e.target.closest('[data-action="customize"]');
    if (custom) {
      const id = custom.getAttribute("data-id");
      if (typeof WW.openCustomizer === "function") WW.openCustomizer(id);
      else location.href = WW.link("catalogo/") + "#p=" + encodeURIComponent(id);
      return;
    }

    const qty = e.target.closest("[data-cart-qty]");
    if (qty) {
      const k = qty.getAttribute("data-key");
      const delta = Number(qty.getAttribute("data-cart-qty"));
      const linea = WW.cart.read().find((l) => WW.cart.key(l) === k);
      if (!linea) return;
      if (delta < 0 && linea.qty <= 1) WW.cart.remove(k);
      else WW.cart.setQty(k, linea.qty + delta);
      return;
    }

    const remove = e.target.closest("[data-cart-remove]");
    if (remove) {
      WW.cart.remove(remove.getAttribute("data-key"));
      WW.toast("Producto quitado");
    }
  }

  // ----- Init -----
  async function boot() {
    WW.mountDrawer();
    WW.initHeader();
    document.addEventListener("click", manejarClicks);
    WW.refreshBadge();
    const menu = await WW.loadMenu();
    WW.menu = menu;
    WW.refreshBadge();
    WW.renderDrawer();

    try {
      const cfg = await WW.loadConfig();
      WW.qsa("[data-wa]").forEach((a) => {
        a.href = `https://wa.me/${cfg.whatsapp}`;
        a.target = "_blank";
        a.rel = "noopener";
      });
      WW.qsa("[data-instagram]").forEach((a) => {
        a.href = `https://instagram.com/${cfg.instagram}`;
        a.target = "_blank";
        a.rel = "noopener";
      });
      WW.qsa("[data-year]").forEach((el) => {
        el.textContent = new Date().getFullYear();
      });
    } catch {
      /* la config es opcional para renderizar */
    }

    return menu;
  }

  WW.init = () => {
    if (!WW._initPromise) WW._initPromise = boot();
    return WW._initPromise;
  };

  global.WW = WW;
})(window);
