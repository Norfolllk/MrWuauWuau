(function () {
  "use strict";

  let MENU = null;
  let carrito = [];
  let filtro = "todos";
  let busqueda = "";
  let TOKEN = localStorage.getItem("ww_admin_token") || "";

  const $ = (id) => document.getElementById(id);

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function productos() {
    if (!MENU) return [];
    const texto = busqueda.trim().toLowerCase();
    return MENU.products.filter((p) => {
      const okFiltro = filtro === "todos" || p.categoria === filtro;
      const okTexto = !texto || p.nombre.toLowerCase().includes(texto);
      return okFiltro && okTexto;
    });
  }

  function renderFiltros() {
    const cont = $("pos-filtros");
    if (!cont || !MENU) return;
    const categorias = [{ id: "todos", name: "Todo" }, ...(MENU.categories || [])];
    cont.innerHTML = categorias
      .map(
        (c) =>
          `<button class="chip ${c.id === filtro ? "is-active" : ""}" type="button" data-pos-filter="${WW.esc(c.id)}">${WW.esc(c.name)}</button>`
      )
      .join("");
  }

  function renderGrid() {
    const grid = $("pos-grid");
    if (!grid) return;
    const items = productos();
    grid.innerHTML = items.length
      ? items
          .map(
            (p) => `
        <button class="pos-product" type="button" data-pos-add="${WW.esc(p.id)}">
          <img src="${WW.img(p.img)}" alt="${WW.esc(p.nombre)}" loading="lazy">
          <b>${WW.esc(p.nombre)}</b>
          <span>${WW.money(p.precio)}</span>
        </button>`
          )
          .join("")
      : '<p class="muted">Sin resultados.</p>';
  }

  function agregar(id) {
    const existente = carrito.find((l) => l.id === id && l.picor === "sin");
    if (existente) existente.qty = Math.min(50, existente.qty + 1);
    else carrito.push({ id, qty: 1, picor: "sin", extras: [], nota: "" });
    renderCarrito();
  }

  function renderCarrito() {
    const cont = $("pos-lines");
    if (!cont || !MENU) return;

    if (!carrito.length) {
      cont.innerHTML = '<p class="muted small">Agrega productos del catálogo.</p>';
      if ($("pos-total")) $("pos-total").textContent = "$0.00";
      return;
    }

    cont.innerHTML = carrito
      .map((linea, idx) => {
        const item = WW.pricing.line(linea, MENU);
        if (!item) return "";
        const opciones = (MENU.picor || [])
          .map(
            (p) =>
              `<option value="${WW.esc(p.id)}" ${p.id === linea.picor ? "selected" : ""}>${WW.esc(p.label)}</option>`
          )
          .join("");

        return `
        <div class="pos-line">
          <div>
            <div class="pos-line__top"><b>${WW.esc(item.nombre)}</b><span>${WW.money(item.subtotal)}</span></div>
            <div class="qty">
              <button type="button" data-pos-qty="-1" data-idx="${idx}" aria-label="Quitar uno">−</button>
              <span>${linea.qty}</span>
              <button type="button" data-pos-qty="1" data-idx="${idx}" aria-label="Agregar uno">+</button>
              <select class="select" data-pos-picor="${idx}" data-style="width:auto;padding:4px 8px;font-size:.72rem">${opciones}</select>
            </div>
          </div>
          <button type="button" class="link-danger" data-pos-remove="${idx}">Quitar</button>
        </div>`;
      })
      .join("");

    const totales = WW.pricing.totals(carrito, MENU, "retiro");
    if ($("pos-total")) $("pos-total").textContent = WW.money(totales.total);
  }

  function mostrarTicket(pedido) {
    const items = (pedido.items || [])
      .map(
        (i) =>
          `<div class="t-row"><span>${i.qty}x ${WW.esc(i.nombre)}${
            i.picorLabel ? ` (${WW.esc(i.picorLabel)})` : ""
          }</span><span>${WW.money(i.subtotal)}</span></div>`
      )
      .join("");

    $("pos-ticket").innerHTML = `
      <h3>Mr. WuauWuau</h3>
      <div class="t-center">Quito · Ecuador<br>098 536 3375</div>
      <hr>
      <div class="t-row"><span>Pedido</span><b>${WW.esc(pedido.codigo)}</b></div>
      <div class="t-row"><span>Fecha</span><span>${WW.esc(WW.fecha(pedido.creadoEn))}</span></div>
      <div class="t-row"><span>Cliente</span><span>${WW.esc(pedido.cliente?.nombre || "Mostrador")}</span></div>
      <hr>
      ${items}
      <hr>
      <div class="t-total"><span>TOTAL</span><span>${WW.money(pedido.total)}</span></div>
      <div class="t-row"><span>Pago</span><span>${WW.esc(pedido.metodoPago)}</span></div>
      <div class="t-center" data-style="margin-top:10px">¡Gracias por tu compra!</div>`;

    $("pos-ticket-modal").classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function cerrarTicket() {
    $("pos-ticket-modal")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  async function cobrar() {
    if (!TOKEN) {
      WW.toast("Configura el token de administrador", "error");
      return;
    }
    if (!carrito.length) {
      WW.toast("Agrega productos a la venta", "error");
      return;
    }

    const boton = $("pos-cobrar");
    if (boton) {
      boton.disabled = true;
      boton.dataset.label = boton.textContent;
      boton.textContent = "Procesando…";
    }

    const body = {
      items: carrito.map((l) => ({ id: l.id, qty: l.qty, picor: l.picor, extras: [], nota: "" })),
      cliente: {
        nombre: $("pos-cliente").value.trim() || "Mostrador",
        telefono: $("pos-telefono").value.trim() || "0000000000",
      },
      entrega: { tipo: "retiro" },
      pago: { metodo: $("pos-pago").value },
    };

    try {
      const res = await fetch(WW.apiBase + "/tienda/pos/ventas", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "x-admin-token": TOKEN,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Error HTTP ${res.status}`);

      mostrarTicket(data.data.pedido);
      carrito = [];
      renderCarrito();
      WW.toast("Venta registrada");
    } catch (err) {
      WW.toast(err.message, "error");
    } finally {
      if (boton) {
        boton.disabled = false;
        boton.textContent = boton.dataset.label || "Cobrar";
      }
    }
  }

  ready(async () => {
    try {
      MENU = await WW.init();

      if (TOKEN && $("pos-token")) $("pos-token").value = TOKEN;

      $("pos-token-save")?.addEventListener("click", () => {
        TOKEN = $("pos-token").value.trim();
        if (!TOKEN) {
          WW.toast("Token vacío", "error");
          return;
        }
        localStorage.setItem("ww_admin_token", TOKEN);
        WW.toast("Token guardado");
      });

      renderFiltros();
      renderGrid();
      renderCarrito();

      $("pos-filtros")?.addEventListener("click", (e) => {
        const boton = e.target.closest("[data-pos-filter]");
        if (!boton) return;
        filtro = boton.dataset.posFilter;
        renderFiltros();
        renderGrid();
      });

      $("pos-buscar")?.addEventListener("input", (e) => {
        busqueda = e.target.value;
        renderGrid();
      });

      $("pos-grid")?.addEventListener("click", (e) => {
        const boton = e.target.closest("[data-pos-add]");
        if (boton) agregar(boton.dataset.posAdd);
      });

      $("pos-lines")?.addEventListener("click", (e) => {
        const qty = e.target.closest("[data-pos-qty]");
        if (qty) {
          const idx = Number(qty.dataset.idx);
          const delta = Number(qty.dataset.posQty);
          const linea = carrito[idx];
          if (!linea) return;
          linea.qty += delta;
          if (linea.qty < 1) carrito.splice(idx, 1);
          renderCarrito();
          return;
        }

        const quitar = e.target.closest("[data-pos-remove]");
        if (quitar) {
          carrito.splice(Number(quitar.dataset.posRemove), 1);
          renderCarrito();
        }
      });

      $("pos-lines")?.addEventListener("change", (e) => {
        const selector = e.target.closest("[data-pos-picor]");
        if (!selector) return;
        const idx = Number(selector.dataset.posPicor);
        if (carrito[idx]) {
          carrito[idx].picor = selector.value;
          renderCarrito();
        }
      });

      $("pos-cobrar")?.addEventListener("click", cobrar);
      $("pos-limpiar")?.addEventListener("click", () => {
        carrito = [];
        renderCarrito();
        WW.toast("Venta limpiada");
      });

      $("pos-imprimir")?.addEventListener("click", () => window.print());
      $("pos-cerrar")?.addEventListener("click", cerrarTicket);
      document.querySelectorAll("[data-close-ticket]").forEach((b) => b.addEventListener("click", cerrarTicket));
      $("pos-ticket-modal")?.addEventListener("click", (e) => {
        if (e.target.id === "pos-ticket-modal") cerrarTicket();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") cerrarTicket();
      });
    } catch (err) {
      WW.toast("No se pudo iniciar el POS: " + err.message, "error");
    }
  });
})();
