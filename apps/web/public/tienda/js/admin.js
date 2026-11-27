(function () {
  "use strict";

  const ESTADO_LABEL = {
    pendiente_confirmacion: "Pendiente de confirmación",
    pendiente_pago: "Pendiente de pago",
    pendiente_comprobante: "Pendiente de comprobante",
    comprobante_enviado: "Comprobante enviado",
    pagado: "Pagado",
    en_preparacion: "En preparación",
    en_camino: "En camino",
    entregado: "Entregado",
    cancelado: "Cancelado",
  };

  let TOKEN = localStorage.getItem("ww_admin_token") || "";
  let CONFIG = null;
  let PDF_ACTUAL = null;

  const $ = (id) => document.getElementById(id);
  const etiqueta = (e) => ESTADO_LABEL[e] || e;

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  async function api(path, opciones = {}) {
    const res = await fetch(WW.apiBase + path, {
      ...opciones,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-admin-token": TOKEN,
        ...(opciones.headers || {}),
      },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.error?.message || `Error HTTP ${res.status}`);
    return body.data;
  }

  function renderResumen(r) {
    if (!r) return;
    const kpis = [
      ["Pedidos", r.totalPedidos],
      ["Ventas pagadas", WW.money(r.ventasPagadas)],
      ["Comprobantes por verificar", r.comprobantesPendientes],
      ["Reservas", r.reservas],
    ];
    $("admin-resumen").innerHTML = kpis
      .map(([k, v]) => `<div class="admin-kpi"><span>${WW.esc(k)}</span><b>${WW.esc(String(v))}</b></div>`)
      .join("");
  }

  function renderPedidos(pedidos) {
    const cont = $("admin-pedidos");
    if (!pedidos.length) {
      cont.innerHTML = '<p class="muted">No hay pedidos para este filtro.</p>';
      return;
    }

    cont.innerHTML = pedidos
      .map((o) => {
        const items = (o.items || [])
          .map(
            (i) =>
              `<div><span>${i.qty}× ${WW.esc(i.nombre)} (${WW.esc(i.picorLabel || "sin picor")})${
                i.extrasLabel?.length ? ` + ${WW.esc(i.extrasLabel.join(", "))}` : ""
              }</span><b>${WW.money(i.subtotal)}</b></div>`
          )
          .join("");

        const comprobante = o.comprobante
          ? `<div class="admin-order__meta">
               Comprobante: <b>${WW.esc(o.comprobante.archivo)}</b>
               ${o.comprobante.referencia ? ` · Ref. ${WW.esc(o.comprobante.referencia)}` : ""}
               · ${o.comprobante.verificado ? "verificado" : "pendiente"}
               <br><button class="btn btn--glass btn--sm mt-1" type="button" data-ver="${WW.esc(o.codigo)}">Ver comprobante</button>
             </div>`
          : "";

        const opciones = (CONFIG?.estados || Object.keys(ESTADO_LABEL))
          .map((e) => `<option value="${WW.esc(e)}" ${e === o.estado ? "selected" : ""}>${WW.esc(etiqueta(e))}</option>`)
          .join("");

        return `
        <article class="admin-order glass-card" data-codigo="${WW.esc(o.codigo)}">
          <div class="admin-order__head">
            <h3>${WW.esc(o.codigo)}</h3>
            <span class="badge-estado" data-estado="${WW.esc(o.estado)}">${WW.esc(etiqueta(o.estado))}</span>
          </div>
          <div class="admin-order__meta">
            ${WW.esc(o.cliente?.nombre || "")} · ${WW.esc(o.cliente?.telefono || "")}<br>
            ${WW.esc(WW.fecha(o.creadoEn))} · ${WW.esc(o.metodoPago || "")} · ${o.unidades} u.${o.canal === "pos" ? " · POS" : ""}<br>
            <b data-style="color:var(--yellow);font-size:1.05rem">${WW.money(o.total)}</b>
          </div>
          <div class="admin-order__items">${items}</div>
          ${comprobante}
          <div class="admin-order__actions">
            ${
              o.comprobante && !o.comprobante.verificado
                ? `<button class="btn btn--teal btn--sm" type="button" data-verify="${WW.esc(o.codigo)}">Verificar comprobante</button>`
                : ""
            }
            <select class="select" data-estado-select="${WW.esc(o.codigo)}" data-style="width:auto">${opciones}</select>
            <button class="btn btn--glass btn--sm" type="button" data-set-estado="${WW.esc(o.codigo)}">Actualizar</button>
          </div>
        </article>`;
      })
      .join("");
  }

  async function cargar() {
    if (!TOKEN) {
      WW.toast("Ingresa el token de administrador", "error");
      return;
    }
    const filtro = $("admin-estado")?.value || "";
    const cont = $("admin-pedidos");
    if (cont) cont.innerHTML = '<p class="muted">Cargando pedidos…</p>';
    try {
      const data = await api(`/tienda/admin/pedidos?limit=100${filtro ? `&estado=${encodeURIComponent(filtro)}` : ""}`);
      renderResumen(data.resumen);
      renderPedidos(data.pedidos || []);
    } catch (err) {
      if (cont) cont.innerHTML = `<p class="muted">${WW.esc(err.message)}</p>`;
      WW.toast(err.message, "error");
    }
  }

  async function verComprobante(codigo) {
    try {
      const pedido = await api(`/tienda/admin/pedidos/${encodeURIComponent(codigo)}`);
      const c = pedido.comprobante;
      if (!c) throw new Error("El pedido no tiene comprobante.");
      const cuerpo = $("admin-modal-body");
      if (c.mime && c.mime.startsWith("image/")) {
        PDF_ACTUAL = null;
        cuerpo.innerHTML = `
          <p class="small muted">${WW.esc(c.archivo)}${c.referencia ? ` · Ref. ${WW.esc(c.referencia)}` : ""}</p>
          <img src="${WW.esc(c.dataUrl)}" alt="Comprobante ${WW.esc(codigo)}">`;
      } else {
        PDF_ACTUAL = c.dataUrl;
        cuerpo.innerHTML = `
          <p class="small muted">${WW.esc(c.archivo)}${c.referencia ? ` · Ref. ${WW.esc(c.referencia)}` : ""}</p>
          <button class="btn btn--glass" type="button" id="abrir-pdf">Abrir PDF</button>`;
        $("abrir-pdf").addEventListener("click", abrirPdf);
      }
      abrirModal();
    } catch (err) {
      WW.toast(err.message, "error");
    }
  }

  function abrirPdf() {
    if (!PDF_ACTUAL) return;
    try {
      const [cabecera, base64] = PDF_ACTUAL.split(",");
      const mime = (cabecera.match(/data:(.*?);/) || [])[1] || "application/pdf";
      const binario = atob(base64);
      const bytes = new Uint8Array(binario.length);
      for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      window.open(url, "_blank", "noopener");
    } catch {
      WW.toast("No se pudo abrir el PDF", "error");
    }
  }

  function abrirModal() {
    $("admin-modal")?.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function cerrarModal() {
    $("admin-modal")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  async function verificar(codigo) {
    try {
      await api(`/tienda/admin/pedidos/${encodeURIComponent(codigo)}/comprobante/verificar`, {
        method: "POST",
        body: JSON.stringify({ verificado: true, actor: "panel" }),
      });
      WW.toast(`Comprobante ${codigo} verificado`);
      await cargar();
    } catch (err) {
      WW.toast(err.message, "error");
    }
  }

  async function cambiarEstado(codigo, estado) {
    try {
      await api(`/tienda/admin/pedidos/${encodeURIComponent(codigo)}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado }),
      });
      WW.toast(`${codigo} → ${etiqueta(estado)}`);
      await cargar();
    } catch (err) {
      WW.toast(err.message, "error");
    }
  }

  ready(async () => {
    try {
      await WW.init();
      CONFIG = await WW.loadConfig();

      const fillEstados = (select) => {
        if (!select) return;
        const estados = CONFIG.estados || Object.keys(ESTADO_LABEL);
        select.innerHTML =
          select.id === "admin-estado"
            ? '<option value="">Todos</option>' +
              estados.map((e) => `<option value="${WW.esc(e)}">${WW.esc(etiqueta(e))}</option>`).join("")
            : estados.map((e) => `<option value="${WW.esc(e)}">${WW.esc(etiqueta(e))}</option>`).join("");
      };
      fillEstados($("admin-estado"));

      if (TOKEN && $("admin-token")) $("admin-token").value = TOKEN;

      $("token-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        TOKEN = $("admin-token").value.trim();
        if (!TOKEN) {
          WW.toast("Token vacío", "error");
          return;
        }
        localStorage.setItem("ww_admin_token", TOKEN);
        cargar();
      });

      $("admin-refresh")?.addEventListener("click", cargar);
      $("admin-filtrar")?.addEventListener("click", cargar);

      $("admin-pedidos")?.addEventListener("click", (e) => {
        const verify = e.target.closest("[data-verify]");
        if (verify) return verificar(verify.dataset.verify);

        const ver = e.target.closest("[data-ver]");
        if (ver) return verComprobante(ver.dataset.ver);

        const set = e.target.closest("[data-set-estado]");
        if (set) {
          const codigo = set.dataset.setEstado;
          const select = document.querySelector(`[data-estado-select="${codigo}"]`);
          if (select) cambiarEstado(codigo, select.value);
        }
      });

      document.querySelectorAll("[data-close-admin-modal]").forEach((b) => b.addEventListener("click", cerrarModal));
      $("admin-modal")?.addEventListener("click", (e) => {
        if (e.target.id === "admin-modal") cerrarModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") cerrarModal();
      });

      if (TOKEN) cargar();
    } catch (err) {
      WW.toast("No se pudo iniciar el panel: " + err.message, "error");
    }
  });
})();
