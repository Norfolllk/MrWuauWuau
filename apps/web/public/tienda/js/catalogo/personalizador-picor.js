(function () {
  "use strict";

  let MENU = null;
  let filtro = "todos";
  let actual = null;
  let seleccion = { picor: "sin", extras: [], qty: 1, nota: "" };

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function el(id) {
    return document.getElementById(id);
  }

  function productosFiltrados() {
    if (!MENU) return [];
    if (filtro === "todos") return MENU.products;
    return MENU.products.filter((p) => p.categoria === filtro);
  }

  function renderCatalogo() {
    const grid = el("catalog-grid");
    if (!grid) return;
    const items = productosFiltrados();
    grid.innerHTML = items.length
      ? items.map((p) => WW.productCard(p, MENU)).join("")
      : '<p class="muted">No hay productos en esta categoría.</p>';
  }

  function renderFiltros() {
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === filtro);
    });
  }

  function totalSeleccion() {
    if (!actual) return 0;
    const linea = WW.pricing.line({ id: actual.id, qty: seleccion.qty, picor: seleccion.picor, extras: seleccion.extras }, MENU);
    return linea ? linea.subtotal : 0;
  }

  function renderPicor() {
    const cont = el("cz-picor");
    if (!cont) return;
    cont.innerHTML = (MENU.picor || [])
      .map(
        (p) => `<button type="button" data-picor="${WW.esc(p.id)}" class="${p.id === seleccion.picor ? "is-active" : ""}">
          ${WW.esc(p.label)}${p.precio ? ` +${WW.money(p.precio)}` : ""}
        </button>`
      )
      .join("");
    cont.querySelectorAll("[data-picor]").forEach((b) => {
      b.addEventListener("click", () => {
        seleccion.picor = b.dataset.picor;
        renderPicor();
        renderTotal();
      });
    });
  }

  function renderExtras() {
    const cont = el("cz-extras");
    if (!cont) return;
    cont.innerHTML = (MENU.extras || [])
      .map(
        (e) => `<label class="check-pill">
          <input type="checkbox" value="${WW.esc(e.id)}" ${seleccion.extras.includes(e.id) ? "checked" : ""}>
          ${WW.esc(e.label)}
          <span>+${WW.money(e.precio)}</span>
        </label>`
      )
      .join("");
    cont.querySelectorAll("input[type=checkbox]").forEach((c) => {
      c.addEventListener("change", () => {
        seleccion.extras = Array.from(cont.querySelectorAll("input:checked")).map((x) => x.value);
        renderTotal();
      });
    });
  }

  function renderTotal() {
    const t = el("cz-total");
    if (t) t.textContent = WW.money(totalSeleccion());
  }

  function abrir(id) {
    const producto = MENU.products.find((p) => p.id === id);
    if (!producto) return;
    actual = producto;
    seleccion = { picor: "sin", extras: [], qty: 1, nota: "" };

    el("cz-title").textContent = producto.nombre;
    el("cz-desc").textContent = producto.descripcion;
    el("cz-qty").value = "1";
    el("cz-note").value = "";
    renderPicor();
    renderExtras();
    renderTotal();
    el("customizer").classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function cerrar() {
    el("customizer").classList.remove("is-open");
    document.body.style.overflow = "";
  }

  WW.openCustomizer = abrir;

  ready(async () => {
    try {
      MENU = await WW.init();
      renderFiltros();
      renderCatalogo();

      document.querySelectorAll("[data-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          filtro = btn.dataset.filter;
          renderFiltros();
          renderCatalogo();
        });
      });

      document.querySelectorAll("[data-close-customizer]").forEach((b) => b.addEventListener("click", cerrar));
      el("customizer").addEventListener("click", (e) => {
        if (e.target.id === "customizer") cerrar();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") cerrar();
      });

      el("cz-qty").addEventListener("input", () => {
        seleccion.qty = Math.max(1, Math.min(50, parseInt(el("cz-qty").value, 10) || 1));
        renderTotal();
      });
      el("cz-note").addEventListener("input", () => {
        seleccion.nota = el("cz-note").value.slice(0, 120);
      });

      el("cz-add").addEventListener("click", () => {
        if (!actual) return;
        WW.cart.add({
          id: actual.id,
          qty: seleccion.qty,
          picor: seleccion.picor,
          extras: seleccion.extras,
          nota: seleccion.nota,
        });
        WW.toast(`${actual.nombre} agregado`);
        cerrar();
      });

      const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
      if (hash.get("p")) abrir(hash.get("p"));
    } catch (err) {
      WW.toast("No se pudo cargar el catálogo: " + err.message, "error");
    }
  });
})();
