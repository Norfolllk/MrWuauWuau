/* PARTIALS — única referencia por página. Calcula el prefijo relativo a /packages,
   inyecta CSS + resto de scripts, y monta header/sidebar/footer desde ui/partials.
   Equivalente del AppLayout del frontend (mi_proyecto). */
(() => {
  const here = (document.currentScript && document.currentScript.src) || "";
  const pageDir = location.pathname.slice(0, location.pathname.lastIndexOf("/") + 1);
  const depth = pageDir.split("/").filter(Boolean).length;
  const BASE = "../".repeat(depth) + "packages/";
  const CSS = ["tokens.css", "base.css", "components.css", "theme.css"];
  const JS = ["site.js", "data.js", "utils.js", "i18n.js", "auth.js", "api.js", "ui.js"];

  window.MP_BASE = BASE;

  const link = (href, rel = "stylesheet") => {
    const el = document.createElement("link");
    el.rel = rel;
    el.href = href;
    document.head.appendChild(el);
  };

  const load = (href) =>
    new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = href;
      s.async = false;
      s.addEventListener("load", res);
      s.addEventListener("error", () => rej(new Error("no carga " + href)));
      document.body.appendChild(s);
    });

  const frag = async (file) => {
    const res = await fetch(BASE + "ui/partials/" + file);
    const html = await res.text();
    const host = document.createElement("template");
    host.innerHTML = html;
    /* reescribir rutas relativas de assets dentro del partial hacia BASE */
    host.content.querySelectorAll("[data-path]").forEach((el) => {
      el.setAttribute(el.tagName === "IMG" ? "src" : "href", BASE + el.dataset.path);
    });
    return host.content;
  };

  const mount = (selector) => {
    const el = document.querySelector(selector);
    return el ? el : null;
  };

  const appRoot = () => {
    const seg = location.pathname.split("/").filter(Boolean);
    const i = seg.indexOf("apps");
    if (i === -1) return location.pathname;
    const up = seg.length - (i + 1);
    return seg[i + 1] ? "../".repeat(up) || "./" : location.pathname;
  };

  const activeLink = (href) => {
    const safe = href.split("?")[0];
    return location.pathname.replace(/\/$/ , "") .endsWith(safe.replace(/\/$/,"")) && safe !== "/" && safe !== "";
  };

  const fillNav = async () => {
    const app = document.documentElement.dataset.app || "public";
    const expected = [
      ["apps", app, "index.html"],
      ["apps", app, "index.html", ""],
    ];
    void expected;

    let items = [];
    if (app === "admin") {
      items = [["", "Dashboard"]].concat(MODULES.map((m) => [m.slug + "/", m.name]));
    } else if (app === "client") {
      items = CLIENT_NAV.map(([a, label]) => [a, label]);
    } else if (app === "external") {
      items = EXTERNAL_NAV.map(([a, label]) => [a, label]);
    } else {
      items = PERSONAS.public.nav.map(([a, label]) => [a, label]);
    }

    const root = appRoot();
    const navEl = document.querySelector(".app-sidebar [data-slot='nav']") ||
                  document.querySelector(".app-nav");
    if (!navEl) return;
    navEl.innerHTML = items
      .map(([href, label], idx) => {
        const full = root + href;
        // eslint-disable-next-line no-empty-pattern
        const key = (app + ".nav." + idx);
        void key;
        return `<a class="side-link ${activeLink(full) ? "is-active" : ""}" href="${MP.esc(full)}">${MP.esc(label)}</a>`;
      })
      .join("");
  };

  const injectChrome = async () => {
    const app = document.documentElement.dataset.app || "public";
    const withSidebar = ["admin", "client", "external"].includes(app);
    const header = frag("header.html");
    const mounts = [
      ["[data-mount='header']", header],
    ];
    if (withSidebar) mounts.push(["[data-mount='sidebar']", await frag("sidebar.html")]);
    mounts.push(["[data-mount='footer']", await frag("footer.html")]);
    if (!withSidebar) document.querySelector(".layout")?.classList.remove("layout--sidebar");
    for (const [sel, content] of mounts) {
      const target = mount(sel);
      if (target) target.replaceWith(content);
    }
    const brand = MP.$(".app-brand");
    if (brand) {
      brand.href = appRoot();
      const img = brand.querySelector("img");
      if (img) img.src = BASE + "assets/images/logos/logo.svg";
    }
    const year = MP.$("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
    const footLink = MP.$("[data-equiv-link]");
    if (footLink) footLink.href = BASE.replace(/packages\/$/, "docs/equivalencias.html");
    await fillNav();
    document.querySelectorAll(".app-nav .side-link").forEach((a) => a.classList.remove("side-link"));
  };

  const boot = () => {
    const app = document.documentElement.dataset.app || "public";
    const slug = document.body.dataset.page || "dashboard";
    MP.initTheme();
    MP.initAuth();
    MP.initForms();
    MP.hydrate(slug === "dashboard" && app === "admin" ? "dashboard" : slug, app);
    MP.setLang(document.documentElement.lang || "es");
    MP.debug("boot " + app + "/" + slug);
  };

  (async () => {
    CSS.forEach((f) => link(BASE + "ui/css/" + f));
    link(BASE + "assets/favicon.svg", "icon");
    await Promise.all(JS.map((f) => load(BASE + "ui/js/" + f)));
    await injectChrome();
    boot();
  })().catch((err) => {
    console.error("[mp] fallo de partials:", err);
    document.body.innerHTML =
      '<main class="container" data-style="padding:3rem"><h1>Error de arranque</h1><pre>' + MP.esc(String(err)) + "</pre></main>";
  });
})();