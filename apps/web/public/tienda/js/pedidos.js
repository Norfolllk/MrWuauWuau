(function () {
  "use strict";

  const ESTADO_LABEL = {
    pendiente_confirmacion: "Pendiente de confirmación",
    pendiente_pago: "Pendiente de pago",
    pendiente_comprobante: "Pendiente de comprobante",
    comprobante_enviado: "Comprobante en verificación",
    pagado: "Pagado",
    en_preparacion: "En preparación",
    en_camino: "En camino",
    entregado: "Entregado",
    cancelado: "Cancelado",
  };

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  const $ = (id) => document.getElementById(id);

  function fila(p) {
    return `
      <div class="cart-row">
        <div class="cart-row__main">
          <strong>${WW.esc(p.codigo)}</strong>
          <div class="cart-row__meta">${WW.esc(ESTADO_LABEL[p.estado] || p.estado)} · ${WW.esc(WW.fecha(p.creadoEn))}</div>
        </div>
        <div class="cart-row__right">
          <b>${WW.money(p.total)}</b>
          <a class="link-danger" data-style="color:var(--teal-light)" href="${WW.link("seguimiento.html")}?codigo=${encodeURIComponent(p.codigo)}&token=${encodeURIComponent(p.token || "")}">Ver estado</a>
        </div>
      </div>`;
  }

  function renderLocales() {
    const box = $("mis-pedidos");
    if (!box) return;
    let pedidos = [];
    try {
      pedidos = JSON.parse(localStorage.getItem("ww_orders") || "[]");
    } catch {
      pedidos = [];
    }
    box.innerHTML = pedidos.length
      ? pedidos.map(fila).join("")
      : '<p class="muted small">Todavía no hay pedidos guardados en este navegador. Busca por teléfono abajo.</p>';
  }

  async function buscarPorTelefono(telefono) {
    const box = $("resultado-telefono");
    if (box) box.innerHTML = '<p class="muted small">Buscando…</p>';
    try {
      const data = await WW.api.get(`/tienda/pedidos?telefono=${encodeURIComponent(telefono)}`);
      const pedidos = data.pedidos || [];
      if (box) {
        box.innerHTML = pedidos.length
          ? pedidos.map(fila).join("")
          : '<p class="muted small">No encontramos pedidos para ese teléfono.</p>';
      }
    } catch (err) {
      if (box) box.innerHTML = `<p class="muted small">${WW.esc(err.message)}</p>`;
      WW.toast(err.message, "error");
    }
  }

  ready(async () => {
    try {
      await WW.init();
    } catch {
      /* sin menú también se puede consultar */
    }
    renderLocales();

    const form = $("telefono-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        buscarPorTelefono($("telefono-buscar").value.trim());
      });
    }
  });
})();
