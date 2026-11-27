/* CSP shim: aplica data-style via CSSOM (permitido) y delega clicks sin inline handlers. */
(function () {
  "use strict";

  function aplicar(el) {
    if (!el || el.nodeType !== 1) return;
    var css = el.getAttribute("data-style");
    if (css === null) return;
    el.removeAttribute("data-style");
    try {
      el.style.cssText = css;
    } catch (e) {
      /* estilo inválido: se ignora */
    }
  }

  function recorrer(root) {
    if (!root) return;
    if (root.nodeType === 1) aplicar(root);
    var lista = root.querySelectorAll ? root.querySelectorAll("[data-style]") : [];
    for (var i = 0; i < lista.length; i += 1) aplicar(lista[i]);
  }

  document.addEventListener("DOMContentLoaded", function () {
    recorrer(document.documentElement);
  });

  if (window.MutationObserver) {
    new MutationObserver(function (mutaciones) {
      for (var i = 0; i < mutaciones.length; i += 1) {
        var m = mutaciones[i];
        if (m.type === "attributes") aplicar(m.target);
        else {
          for (var j = 0; j < m.addedNodes.length; j += 1) recorrer(m.addedNodes[j]);
        }
      }
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-style"]
    });
  }

  document.addEventListener("click", function (event) {
    var flip = event.target.closest ? event.target.closest("[data-flip]") : null;
    if (flip) {
      event.stopPropagation();
      flip.classList.toggle("flipped");
      return;
    }
    var login = event.target.closest ? event.target.closest("[data-login]") : null;
    if (login) {
      event.preventDefault();
      if (typeof window.openLogin === "function") window.openLogin();
    }
  });
})();
