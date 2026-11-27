(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(async () => {
    try {
      const menu = await WW.init();
      const slider = document.getElementById("home-slider") || document.getElementById("menu-slider");
      if (slider) slider.innerHTML = menu.products.map((p) => WW.productCard(p, menu)).join("");
    } catch (err) {
      WW.toast("No se pudo cargar el menú: " + err.message, "error");
    }
  });
})();
