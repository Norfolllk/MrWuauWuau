(function () {
  "use strict";

  WW.geo = {
    obtener() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Tu navegador no soporta geolocalización."));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            }),
          () => reject(new Error("No pudimos obtener tu ubicación. Revisa los permisos.")),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
    },
  };

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(() => {
    document.querySelectorAll("[data-geo]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const status = document.querySelector("[data-geo-status]");
        try {
          btn.disabled = true;
          if (status) status.textContent = "Obteniendo ubicación…";
          const c = await WW.geo.obtener();
          const lat = document.querySelector("[data-lat]");
          const lng = document.querySelector("[data-lng]");
          if (lat) lat.value = c.lat.toFixed(7);
          if (lng) lng.value = c.lng.toFixed(7);
          if (status) {
            status.innerHTML =
              `Ubicación lista (±${Math.round(c.accuracy)} m) · ` +
              `<a href="https://maps.google.com/?q=${c.lat},${c.lng}" target="_blank" rel="noopener">ver mapa</a>`;
          }
          WW.toast("Ubicación capturada");
        } catch (err) {
          if (status) status.textContent = err.message;
          WW.toast(err.message, "error");
        } finally {
          btn.disabled = false;
        }
      });
    });
  });
})();
