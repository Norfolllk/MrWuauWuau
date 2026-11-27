(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  const $ = (id) => document.getElementById(id);

  ready(async () => {
    try {
      await WW.init();
    } catch {
      /* la reserva puede enviarse sin menú */
    }

    const fecha = $("fecha");
    if (fecha) fecha.min = new Date().toISOString().slice(0, 10);

    const form = $("agenda-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const btn = $("agenda-submit");
      if (btn) {
        btn.disabled = true;
        btn.dataset.label = btn.textContent;
        btn.textContent = "Enviando…";
      }

      const body = {
        nombre: $("nombre").value.trim(),
        telefono: $("telefono").value.trim(),
        fecha: $("fecha").value,
        horario: $("horario") ? $("horario").value : "",
        tipo: $("tipo") ? $("tipo").value : "Pedido para evento",
        combo: $("combo") ? $("combo").value : "",
        personas: $("personas") ? Number($("personas").value) : 1,
        direccion: $("direccion") ? $("direccion").value.trim() : "",
        detalles: $("detalles") ? $("detalles").value.trim() : "",
      };

      try {
        const data = await WW.api.post("/tienda/agenda", body);
        const box = $("agenda-result");
        if (box) {
          box.innerHTML = `
            <h3>Reserva ${WW.esc(data.reserva.id)}</h3>
            <p class="small mt-1">Recibimos tu solicitud para el ${WW.esc(data.reserva.fecha)}. Te confirmamos por WhatsApp.</p>
            <div class="result__actions">
              <a class="btn btn--teal btn--sm" href="${WW.esc(data.whatsapp)}" target="_blank" rel="noopener">Confirmar por WhatsApp</a>
              <a class="btn btn--ghost btn--sm" href="${WW.link("catalogo/")}">Ver catálogo</a>
            </div>`;
          box.classList.add("is-visible");
          box.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        WW.toast("Reserva enviada");
        form.reset();
      } catch (err) {
        WW.toast(err.message, "error");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = btn.dataset.label || "Enviar reserva";
        }
      }
    });
  });
})();
