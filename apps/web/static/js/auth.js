/* AUTH — sesión de demostración por rol (localStorage).
   Equivalente de frontend/src/store/auth-store.ts + services/auth.service.ts.
   Roles: admin | cliente | externo (matrix de docs/personas.md) */
MP.AUTH_KEY = "mp_session";
MP.getSession = () => {
  try { return JSON.parse(localStorage.getItem(MP.AUTH_KEY)); } catch { return null; }
};
MP.setSession = (session) =>
  localStorage.setItem(MP.AUTH_KEY, session ? JSON.stringify(session) : "");
MP.clearSession = () => localStorage.removeItem(MP.AUTH_KEY);

MP.appHome = (role) =>
  ({ admin: "/apps/admin/", cliente: "/apps/client/", externo: "/apps/external/" })[role] ||
  "/apps/public/";

MP.redirectFor = (newSession) => {
  MP.setSession(newSession);
  location.href = MP.appHome(newSession.role);
};

MP.initAuth = () => {
  const session = MP.getSession();
  const slot = MP.$("[data-slot='auth']");
  const page = document.body && document.body.dataset.page;

  if (slot) {
    if (session) {
      slot.innerHTML =
        `<span class="app-avatar" title="${MP.esc(session.email || session.role)}">${MP.esc(session.role[0].toUpperCase())}</span>` +
        `<a class="btn btn--ghost" href="#" data-logout data-i18n="user.logout">Salir</a>`;
      const out = slot.querySelector("[data-logout]");
      out.addEventListener("click", (e) => { e.preventDefault(); MP.clearSession(); location.reload(); });
    } else {
      const loginHref = (window.MP_BASE || "../../packages/").replace(/packages\/$/, "apps/public/login/");
      slot.innerHTML =
        `<a class="btn btn--outline" href="${MP.esc(loginHref)}" data-i18n="nav.acceso">Acceso</a>` +
        `<a class="btn btn--primary" href="${MP.esc(loginHref.replace("/login/", "/registro/"))}" data-i18n="nav.registro">Registro</a>`;
    }
    MP.applyI18n(slot);
  }

  /* Gate de demostración: las apps admin/client/external piden sesión (?demo=1 para pasar) */
  if (["admin", "client", "external"].includes(document.documentElement.dataset.app) &&
      !session && !new URLSearchParams(location.search).has("demo") && page !== "login") {
    const alertBox = MP.$("[data-gate]");
    if (alertBox) {
      alertBox.innerHTML =
        '<div class="alert alert--info">Sesión de demostración no iniciada. ' +
        '<button class="btn btn--primary" id="mp-demo-login">Entrar como demo</button></div>';
      MP.$("#mp-demo-login").addEventListener("click", () => {
        const appl = document.documentElement.dataset.app;
        const role = appl === "client" ? "cliente" : appl === "external" ? "externo" : "admin";
        MP.redirectFor({ role, email: "demo@" + appl + ".local" });
      });
    }
  }
};