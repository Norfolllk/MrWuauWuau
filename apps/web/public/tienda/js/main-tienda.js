(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(async () => {
    try {
      const menu = await WW.init();
      const cfg = await WW.loadConfig();

      const destacados = menu.products
        .filter((p) => (p.tags || []).includes("favorito") || p.categoria === "combos")
        .slice(0, 4);
      const grid = document.getElementById("featured-grid");
      if (grid) grid.innerHTML = destacados.map((p) => WW.productCard(p, menu)).join("");

      const slider = document.getElementById("home-slider");
      if (slider) slider.innerHTML = menu.products.map((p) => WW.productCard(p, menu)).join("");

      document.querySelectorAll("[data-wa]").forEach((a) => {
        a.href = `https://wa.me/${cfg.whatsapp}`;
        a.target = "_blank";
        a.rel = "noopener";
      });
      document.querySelectorAll("[data-instagram]").forEach((a) => {
        a.href = `https://instagram.com/${cfg.instagram}`;
        a.target = "_blank";
        a.rel = "noopener";
      });

      const year = document.querySelector("[data-year]");
      if (year) year.textContent = new Date().getFullYear();
    } catch (err) {
      WW.toast("No se pudo cargar la tienda: " + err.message, "error");
    }
  });
})();
