// Galeria de historias (assets/js/galeria-historias.js).
// Lee assets/data/historias.json y pinta un mosaico con carga diferida.
(function () {
  "use strict";

  var cont = document.getElementById("historias-grid");
  if (!cont) return;

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  fetch("assets/data/historias.json", { headers: { Accept: "application/json" } })
    .then(function (r) {
      if (!r.ok) throw new Error("http_" + r.status);
      return r.json();
    })
    .then(function (data) {
      var lista = (data && data.imagenes) || [];
      var base = (data && data.base) || "/assets/pictures/historias/";
      if (!lista.length) {
        cont.innerHTML = '<p class="muted">Muy pronto compartiremos mas fotos.</p>';
        return;
      }
      cont.innerHTML = lista
        .map(function (archivo, i) {
          return (
            '<a class="card reveal historia" href="' + esc(base + archivo) + '" target="_blank" rel="noopener" ' +
            'aria-label="Historia ' + (i + 1) + '">' +
            '<img src="' + esc(base + archivo) + '" alt="Historia ' + (i + 1) + ' de Mr. WuauWuau" ' +
            'loading="lazy" decoding="async"></a>'
          );
        })
        .join("");
      // Reutiliza el observer de .reveal que ya activa site.js si existe.
      if ("IntersectionObserver" in window) {
        var obs = new IntersectionObserver(function (entradas) {
          entradas.forEach(function (e) {
            if (e.isIntersecting) {
              e.target.classList.add("visible");
              obs.unobserve(e.target);
            }
          });
        });
        cont.querySelectorAll(".reveal").forEach(function (el) { obs.observe(el); });
      } else {
        cont.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("visible"); });
      }
    })
    .catch(function () {
      cont.innerHTML = '<p class="muted">No pudimos cargar las historias. Intenta de nuevo.</p>';
    });
})();
