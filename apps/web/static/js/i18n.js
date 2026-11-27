/* I18N — diccionarios es/en + aplicación de data-i18n.
   Equivalente de frontend/src/i18n/messages/{es,en}.json + request.ts */
const I18N = {
  es: {
    "nav.inicio": "Inicio", "nav.catalogo": "Catálogo", "nav.sobre": "Sobre nosotros",
    "nav.contacto": "Contáctenos", "nav.blog": "Blog", "nav.acceso": "Acceso",
    "nav.registro": "Registro", "nav.miPortal": "Mi portal", "nav.dashboard": "Dashboard",
    "user.logout": "Salir", "user.login": "Iniciar sesión",
    "session.guest": "Invitado",
  },
  en: {
    "nav.inicio": "Home", "nav.catalogo": "Catalog", "nav.sobre": "About us",
    "nav.contacto": "Contact", "nav.blog": "Blog", "nav.acceso": "Sign in",
    "nav.registro": "Sign up", "nav.miPortal": "My portal", "nav.dashboard": "Dashboard",
    "user.logout": "Log out", "user.login": "Sign in", "session.guest": "Guest",
  },
};

MP.lang = () => document.documentElement.lang || "es";
MP.setLang = (l) => {
  document.documentElement.lang = l;
  MP.applyI18n(document);
  const links = MP.$$("[data-lang-switch]");
  links.forEach((a) => (a.textContent = l === "es" ? "EN" : "ES"));
};
MP.applyI18n = (root) => {
  const dict = I18N[MP.lang()] || I18N.es;
  MP.$$("[data-i18n]", root).forEach((el) => {
    const key = el.dataset.i18n;
    if (key in dict) el.textContent = dict[key];
  });
};