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

  function render(data) {
    const box = $("track-result");
    if (!box) return;
    const p = data.pedido;
    const historial = Array.isArray(p.historial) && p.historial.length ? p.historial : [{ estado: p.estado, en: p.creadoEn }];

    const pasos = historial
      .map((h, idx) => {
        const esUltimo = idx === historial.length - 1;
        return `
        <div class="tl-step ${esUltimo ? "is-current" : "is-done"}">
          <div class="tl-dot-wrap"><div class="tl-dot"></div><div class="tl-line"></div></div>
          <div class="tl-body">
            <strong>${WW.esc(ESTADO_LABEL[h.estado] || h.estado)}</strong>
            <span>${WW.esc(WW.fecha(h.en))}</span>
          </div>
        </div>`;
      })
      .join("");

    const items = (p.items || [])
      .map((i) => `<div><span>${i.qty}× ${WW.esc(i.nombre)}</span><b>${WW.money(i.subtotal)}</b></div>`)
      .join("");

    box.innerHTML = `
      <div class="glass-card">
        <div class="section__head" data-style="margin-bottom:6px">
          <div>
            <h2 data-style="font-size:1.4rem">Pedido ${WW.esc(p.codigo)}</h2>
            <p class="small muted">${WW.esc(ESTADO_LABEL[p.estado] || p.estado)} · ${WW.esc(WW.fecha(p.creadoEn))}</p>
          </div>
          <a class="btn btn--teal btn--sm" href="${WW.esc(data.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>
        </div>
        <div class="timeline">${pasos}</div>
        <div class="order-items">
          ${items}
          <div data-style="border-top:1px solid var(--glass-border);padding-top:8px;margin-top:6px">
            <span>Envío (${WW.esc(p.entrega?.zonaId || "retiro")})</span><b>${p.envio ? WW.money(p.envio) : "Gratis"}</b>
          </div>
          <div><span>Total</span><b data-style="color:var(--yellow)">${WW.money(p.total)}</b></div>
        </div>
      </div>`;
  }

  function tokenLocal(codigo) {
    try {
      const lista = JSON.parse(localStorage.getItem("ww_orders") || "[]");
      const pedido = lista.find((p) => String(p.codigo).toUpperCase() === String(codigo).toUpperCase());
      return (pedido && pedido.token) || "";
    } catch (e) {
      return "";
    }
  }

  async function buscar(codigo, token) {
    const box = $("track-result");
    if (!codigo) return;
    const clave = token || tokenLocal(codigo);
    if (!clave) {
      const aviso = "Necesitas el enlace completo de tu pedido (incluye un token). Revisa el mensaje de confirmación o la sección Mis pedidos.";
      if (box) box.innerHTML = `<div class="glass-card"><p>${WW.esc(aviso)}</p></div>`;
      WW.toast(aviso, "error");
      return;
    }
    if (box) box.innerHTML = '<p class="muted">Buscando pedido.</p>';
    try {
      const data = await WW.api.get(`/tienda/pedidos/${encodeURIComponent(codigo)}?token=${encodeURIComponent(clave)}`);
      render(data);
    } catch (err) {
      if (box) box.innerHTML = `<div class="glass-card"><p>${WW.esc(err.message)}</p></div>`;
      WW.toast(err.message, "error");
    }
  }

  ready(async () => {
    try {
      await WW.init();
    } catch {
      /* el menú no es necesario para rastrear */
    }

    const form = $("track-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const codigo = ($("codigo") && $("codigo").value.trim()) || "";
        buscar(codigo.toUpperCase(), tokenLocal(codigo));
      });
    }

    const params = new URLSearchParams(location.search);
    if (params.get("codigo")) {
      const codigo = params.get("codigo").toUpperCase();
      const token = params.get("token") || tokenLocal(codigo);
      if ($("codigo")) $("codigo").value = codigo;
      buscar(codigo, token);
    }
  });
})();
