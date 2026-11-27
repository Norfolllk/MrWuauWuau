(function () {
  "use strict";

  const ESTADO_LABEL = {
    pendiente_confirmacion: "Pendiente de confirmación por WhatsApp",
    pendiente_pago: "Pendiente de pago",
    pendiente_comprobante: "Pendiente de comprobante bancario",
    comprobante_enviado: "Comprobante recibido · en verificación",
    pagado: "Pagado",
    en_preparacion: "En preparación",
    en_camino: "En camino",
    entregado: "Entregado",
    cancelado: "Cancelado",
  };

  let MENU = null;
  let CONFIG = null;
  let pedidoCreado = null;

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  const $ = (id) => document.getElementById(id);
  const val = (id) => ($(id) ? $(id).value.trim() : "");

  function metodoActual() {
    const checked = document.querySelector('input[name="pago"]:checked');
    return checked ? checked.value : "whatsapp";
  }

  function tipoEntrega() {
    const checked = document.querySelector('input[name="entrega-tipo"]:checked');
    return checked ? checked.value : "retiro";
  }

  function zonaActual() {
    return val("entrega-zona") || (tipoEntrega() === "delivery" ? "quito-norte" : "retiro");
  }

  function renderZonas() {
    const select = $("entrega-zona");
    if (!select || !MENU) return;
    select.innerHTML = (MENU.delivery || [])
      .map((z) => `<option value="${WW.esc(z.id)}">${WW.esc(z.label)}${z.precio ? ` · ${WW.money(z.precio)}` : ""}</option>`)
      .join("");
    select.value = tipoEntrega() === "delivery" ? "quito-norte" : "retiro";
  }

  function renderCarrito() {
    const lista = $("cart-list");
    const vacio = $("cart-empty");
    const submit = $("pay-submit");
    if (!lista || !MENU) return;

    const lineas = WW.cart.read();
    if (!lineas.length) {
      lista.innerHTML = "";
      if (vacio) vacio.classList.toggle("hidden", Boolean(pedidoCreado));
      if (submit) submit.disabled = true;
      if (!pedidoCreado) renderTotales();
      return;
    }

    if (vacio) vacio.classList.add("hidden");
    if (submit) submit.disabled = false;

    lista.innerHTML = lineas
      .map((l) => {
        const item = WW.pricing.line(l, MENU);
        if (!item) return "";
        const k = WW.esc(WW.cart.key(l));
        const meta = [item.picorLabel, ...(item.extrasLabel || [])].filter(Boolean).join(" · ");
        return `
        <div class="cart-row">
          <img src="${WW.img(item.img)}" alt="${WW.esc(item.nombre)}">
          <div class="cart-row__main">
            <strong>${WW.esc(item.nombre)}</strong>
            <div class="cart-row__meta">${WW.esc(meta || "Sin extras")}${item.nota ? ` · “${WW.esc(item.nota)}”` : ""}</div>
            <div class="qty">
              <button type="button" data-cart-qty="-1" data-key="${k}" aria-label="Quitar uno">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-qty="1" data-key="${k}" aria-label="Agregar uno">+</button>
            </div>
          </div>
          <div class="cart-row__right">
            <b>${WW.money(item.subtotal)}</b>
            <button type="button" class="link-danger" data-cart-remove data-key="${k}">Quitar</button>
          </div>
        </div>`;
      })
      .join("");

    renderTotales();
  }

  function renderTotales() {
    if (!MENU) return;
    const t = WW.pricing.totals(WW.cart.read(), MENU, zonaActual());
    if ($("sum-subtotal")) $("sum-subtotal").textContent = WW.money(t.subtotal);
    if ($("sum-envio")) $("sum-envio").textContent = t.envio ? WW.money(t.envio) : "Gratis";
    if ($("sum-total")) $("sum-total").textContent = WW.money(t.total);
    if ($("sum-units")) $("sum-units").textContent = String(t.unidades);
    if ($("sum-zona")) $("sum-zona").textContent = t.zona.label;
  }

  function actualizarPaneles() {
    const metodo = metodoActual();
    document.querySelectorAll("[data-pay-panel]").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.payPanel !== metodo);
    });
    const pasarela = CONFIG?.pasarela || {};
    const labels = {
      whatsapp: "Crear pedido y enviar por WhatsApp",
      tarjeta: pasarela.checkoutExterno ? `Ir a pagar con ${pasarela.etiqueta || "la pasarela"}` : "Pagar con tarjeta",
      transferencia: "Confirmar pedido por transferencia",
    };
    const btn = $("pay-submit");
    if (btn) btn.textContent = labels[metodo] || "Confirmar pedido";
  }

  function configurarPasarela() {
    const p = CONFIG?.pasarela || {};
    const local = $("local-card-fields");
    const externo = $("external-gateway-note");
    const alerta = $("gateway-warning");
    const desc = $("tarjeta-descripcion");

    if (!p.configurado || p.provider === "off") {
      if (alerta) {
        alerta.textContent = "La pasarela no está configurada. Usa WhatsApp o transferencia.";
        alerta.classList.remove("hidden");
      }
      if (local) local.classList.add("hidden");
      return;
    }

    if (p.checkoutExterno) {
      if (local) local.classList.add("hidden");
      if (externo) externo.classList.remove("hidden");
      if (desc) desc.textContent = `Pago seguro con ${p.etiqueta}.`;
    } else if (desc) {
      desc.textContent = "Pasarela en modo demo: no se cobra dinero real.";
    }
  }

  function aplicarTipoEntrega() {
    const delivery = tipoEntrega() === "delivery";
    const zona = $("entrega-zona");
    if (zona) zona.disabled = !delivery;
    if (!delivery && zona) zona.value = "retiro";
    ["entrega-direccion", "entrega-referencia"].forEach((id) => {
      const input = $(id);
      if (input) input.required = delivery && id === "entrega-direccion";
    });
    const geoWrap = $("geo-wrap");
    if (geoWrap) geoWrap.classList.toggle("hidden", !delivery);
    document.querySelectorAll("[data-delivery-only]").forEach((nod) => {
      nod.classList.toggle("hidden", !delivery);
    });
    renderTotales();
  }

  function datosEntrega() {
    return {
      tipo: tipoEntrega(),
      zonaId: zonaActual(),
      direccion: val("entrega-direccion"),
      referencia: val("entrega-referencia"),
      lat: val("entrega-lat") || null,
      lng: val("entrega-lng") || null,
      fecha: val("entrega-fecha"),
      horario: val("entrega-horario"),
      notas: val("entrega-notas"),
    };
  }

  function datosCliente() {
    return {
      nombre: val("cliente-nombre"),
      telefono: val("cliente-telefono"),
      email: val("cliente-email"),
      cedula: val("cliente-cedula"),
    };
  }

  function mostrarResultado(pedido, whatsapp, nota) {
    const box = $("checkout-result");
    if (!box) return;
    const estado = ESTADO_LABEL[pedido.estado] || pedido.estado;
    box.innerHTML = `
      <h3>Pedido ${WW.esc(pedido.codigo)}</h3>
      <div class="code-badge">${WW.esc(pedido.codigo)}</div>
      <p class="small">${WW.esc(estado)} · Total ${WW.money(pedido.total)} · ${pedido.unidades} ${pedido.unidades === 1 ? "unidad" : "unidades"}</p>
      ${nota ? `<p class="small mt-1">${nota}</p>` : ""}
      <div class="result__actions">
        <a class="btn btn--teal btn--sm" href="${WW.esc(whatsapp)}" target="_blank" rel="noopener">Abrir WhatsApp</a>
        <a class="btn btn--glass btn--sm" href="${WW.link("seguimiento.html")}?codigo=${encodeURIComponent(pedido.codigo)}&token=${encodeURIComponent(pedido.token || "")}">Seguir pedido</a>
        <a class="btn btn--ghost btn--sm" href="${WW.link("catalogo/")}">Seguir comprando</a>
      </div>`;
    box.classList.add("is-visible");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    guardarPedidoLocal(pedido);
    const submit = $("pay-submit");
    if (submit) submit.disabled = true;
  }

  function guardarPedidoLocal(pedido) {
    try {
      const previos = JSON.parse(localStorage.getItem("ww_orders") || "[]");
      const lista = [
        { codigo: pedido.codigo, token: pedido.token || "", total: pedido.total, creadoEn: pedido.creadoEn, estado: pedido.estado },
        ...previos.filter((p) => p.codigo !== pedido.codigo),
      ].slice(0, 30);
      localStorage.setItem("ww_orders", JSON.stringify(lista));
      localStorage.setItem("ww_last_order", pedido.codigo);
    } catch {
      /* localStorage lleno o bloqueado */
    }
  }

  function leerArchivo(file) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve(null);
      if (!/^(image\/(png|jpe?g|webp)|application\/pdf)$/.test(file.type)) {
        reject(new Error("El comprobante debe ser JPG, PNG, WEBP o PDF."));
        return;
      }
      if (file.size > 2_200_000) {
        reject(new Error("El comprobante es muy grande (máx 2.2 MB)."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({ dataUrl: reader.result, filename: file.name });
      reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
      reader.readAsDataURL(file);
    });
  }

  async function crearPedido(metodo) {
    const items = WW.cart.read().map((l) => ({
      id: l.id,
      qty: l.qty,
      picor: l.picor || "sin",
      extras: l.extras || [],
      nota: l.nota || "",
    }));
    return WW.api.post("/tienda/pedidos", {
      items,
      cliente: datosCliente(),
      entrega: datosEntrega(),
      pago: { metodo },
    });
  }

  async function procesar(e) {
    e.preventDefault();
    if (!pedidoCreado) {
      const form = $("checkout-form");
      if (form && !form.reportValidity()) return;
    }

    const metodo = metodoActual();
    const submit = $("pay-submit");
    if (submit) {
      submit.disabled = true;
      submit.dataset.label = submit.textContent;
      submit.textContent = "Procesando…";
    }

    try {
      if (!pedidoCreado) {
        if (!WW.cart.read().length) throw new Error("Tu carrito está vacío.");
        pedidoCreado = await crearPedido(metodo);
      }

      const pedido = pedidoCreado.pedido;
      let whatsapp = pedidoCreado.whatsapp;

      if (metodo === "tarjeta") {
        const intento = await WW.api.post(`/tienda/pedidos/${encodeURIComponent(pedido.codigo)}/pagos/intento?token=${encodeURIComponent(pedido.token || "")}`, {});

        // Pasarela externa (Stripe/Payphone): redirige y se confirma al volver.
        if (intento.checkoutUrl) {
          localStorage.setItem("ww_pending_order", pedido.codigo);
          WW.toast("Redirigiendo a la pasarela…");
          window.location.href = intento.checkoutUrl;
          return;
        }

        if (intento.provider !== "mock") {
          throw new Error("La pasarela no devolvió una URL de pago.");
        }

        const numero = val("tarjeta-numero").replace(/\s+/g, "");
        const exp = val("tarjeta-exp");
        const cvv = val("tarjeta-cvv");
        const titular = val("tarjeta-titular");
        if (numero.replace(/\D/g, "").length < 13) throw new Error("Número de tarjeta inválido.");
        if (!/^\d{2}\/\d{2}$/.test(exp)) throw new Error("Fecha de expiración inválida (MM/AA).");
        if (!/^\d{3,4}$/.test(cvv)) throw new Error("CVV inválido.");
        if (titular.length < 3) throw new Error("Escribe el nombre del titular.");

        const pago = await WW.api.post(`/tienda/pedidos/${encodeURIComponent(pedido.codigo)}/pagos/confirmar?token=${encodeURIComponent(pedido.token || "")}`, {
          intentId: intento.intentId,
          tarjeta: { numero, titular, exp, cvv },
        });
        whatsapp = pago.whatsapp;
        WW.cart.clear();
        mostrarResultado(pago.pedido, whatsapp, `Pago aprobado con ${pago.pedido.pago.tarjeta.marca} ****${pago.pedido.pago.tarjeta.last4}.`);
        WW.toast("Pago aprobado");
        return;
      }

      if (metodo === "transferencia") {
        const file = $("comprobante") && $("comprobante").files ? $("comprobante").files[0] : null;
        if (file) {
          const adjunto = await leerArchivo(file);
          const resp = await WW.api.post(`/tienda/pedidos/${encodeURIComponent(pedido.codigo)}/comprobante?token=${encodeURIComponent(pedido.token || "")}`, {
            dataUrl: adjunto.dataUrl,
            filename: adjunto.filename,
            referencia: val("comprobante-referencia"),
          });
          whatsapp = resp.whatsapp;
          WW.cart.clear();
          mostrarResultado(
            resp.pedido,
            whatsapp,
            "Comprobante recibido. Envíalo también por WhatsApp para verificación inmediata."
          );
          WW.toast("Comprobante enviado");
        } else {
          WW.cart.clear();
          mostrarResultado(
            pedido,
            whatsapp,
            "Transfiere a la cuenta indicada y envíanos el comprobante por WhatsApp para confirmar tu pedido."
          );
          WW.toast("Pedido creado");
        }
        return;
      }

      // WhatsApp
      WW.cart.clear();
      mostrarResultado(pedido, whatsapp, "Te esperamos en WhatsApp para confirmar la entrega.");
      WW.toast("Pedido creado");
      window.open(whatsapp, "_blank", "noopener");
    } catch (err) {
      WW.toast(err.message, "error");
      if (pedidoCreado && pedidoCreado.pedido) {
        mostrarResultado(
          pedidoCreado.pedido,
          pedidoCreado.whatsapp,
          `El pedido quedó creado, pero el paso de pago falló: ${WW.esc(err.message)}`
        );
      }
    } finally {
      if (submit) {
        submit.disabled = Boolean(pedidoCreado) && (pedidoCreado.pedido?.estado === "pagado" || pedidoCreado.pedido?.pagado === true);
        submit.textContent = submit.dataset.label || "Confirmar pedido";
      }
    }
  }

  async function verificarRetornoPasarela() {
    const params = new URLSearchParams(location.search);
    const estado = params.get("pago");
    const codigo = params.get("codigo");
    const token = params.get("token") || "";
    if (!estado || !codigo) return false;

    const box = $("checkout-result");
    const limpiarUrl = () => history.replaceState({}, "", location.pathname);

    if (estado === "cancel") {
      if (box) {
        box.innerHTML = `
          <h3>Pago cancelado</h3>
          <p class="small mt-1">El pedido <b>${WW.esc(codigo)}</b> quedó pendiente. Puedes reintentar o coordinar por WhatsApp.</p>
          <div class="result__actions">
            <a class="btn btn--teal btn--sm" href="https://wa.me/${encodeURIComponent(CONFIG?.whatsapp || "593985363375")}?text=${encodeURIComponent("Hola, quiero coordinar el pago del pedido " + codigo)}" target="_blank" rel="noopener">WhatsApp</a>
            <a class="btn btn--glass btn--sm" href="${WW.link("seguimiento.html")}?codigo=${encodeURIComponent(codigo)}&token=${encodeURIComponent(token)}">Seguir pedido</a>
          </div>`;
        box.classList.add("is-visible");
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      limpiarUrl();
      return true;
    }

    if (estado !== "ok") return false;

    if (box) box.innerHTML = '<p class="muted small">Confirmando pago con la pasarela…</p>';

    for (let intento = 0; intento < 6; intento += 1) {
      try {
        const resp = await WW.api.get(`/tienda/pedidos/${encodeURIComponent(codigo)}/pagos/estado?token=${encodeURIComponent(token)}`);
        if (resp.pedido.estado === "pagado" || resp.pedido.pagado === true) {
          pedidoCreado = { pedido: resp.pedido, whatsapp: resp.whatsapp };
          WW.cart.clear();
          mostrarResultado(resp.pedido, resp.whatsapp, `Pago confirmado con ${resp.proveedor}.`);
          WW.toast("Pago confirmado");
          limpiarUrl();
          return true;
        }
        if (intento === 5) {
          pedidoCreado = { pedido: resp.pedido, whatsapp: resp.whatsapp };
          mostrarResultado(resp.pedido, resp.whatsapp, `Pago en estado ${resp.estadoPago}. Te avisaremos por WhatsApp.`);
        }
      } catch (err) {
        if (intento === 5) {
          WW.toast(err.message, "error");
          if (box) box.innerHTML = `<p class="small">No pudimos verificar el pago: ${WW.esc(err.message)}</p>`;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    limpiarUrl();
    return true;
  }

  ready(async () => {
    try {
      MENU = await WW.init();
      CONFIG = await WW.loadConfig();

      renderZonas();
      aplicarTipoEntrega();
      actualizarPaneles();
      configurarPasarela();
      renderCarrito();
      await verificarRetornoPasarela();

      if (CONFIG.banco) {
        if ($("banco-nombre")) $("banco-nombre").textContent = CONFIG.banco.banco;
        if ($("banco-tipo")) $("banco-tipo").textContent = CONFIG.banco.tipo;
        if ($("banco-cuenta")) $("banco-cuenta").textContent = CONFIG.banco.cuenta;
        if ($("banco-titular")) $("banco-titular").textContent = CONFIG.banco.titular;
        if ($("banco-id")) $("banco-id").textContent = CONFIG.banco.identificacion;
        if ($("banco-nota")) $("banco-nota").textContent = CONFIG.banco.nota;
      }

      if (CONFIG.banco && !CONFIG.banco.configurado) {
        const nota = $("banco-nota");
        if (nota) {
          nota.textContent = "⚠ " + CONFIG.banco.nota;
          nota.style.color = "#ffb4b4";
        }
      }

      const fecha = $("entrega-fecha");
      if (fecha) fecha.min = new Date().toISOString().slice(0, 10);

      document.querySelectorAll('input[name="entrega-tipo"]').forEach((r) => {
        r.addEventListener("change", aplicarTipoEntrega);
      });
      const zona = $("entrega-zona");
      if (zona) zona.addEventListener("change", renderTotales);
      document.querySelectorAll('input[name="pago"]').forEach((r) => {
        r.addEventListener("change", actualizarPaneles);
      });

      document.addEventListener("ww:cart", renderCarrito);

      const form = $("checkout-form");
      if (form) form.addEventListener("submit", procesar);
    } catch (err) {
      WW.toast("No se pudo iniciar el checkout: " + err.message, "error");
    }
  });
})();
