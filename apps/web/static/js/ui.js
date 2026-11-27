/* UI — hidratación de contenido desde data.js: KPIs, tablas, grids, charts, tabs.
   Equivalente de los server actions / widgets del frontend (mi_proyecto). */
MP.initTheme = () => {
  const html = document.documentElement;
  const saved = localStorage.getItem("mp_theme");
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  if (dark) html.dataset.theme = "dark";
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme-toggle]");
    if (!btn) return;
    const next = html.dataset.theme === "dark" ? "light" : "dark";
    html.dataset.theme = next;
    localStorage.setItem("mp_theme", next);
  });
};

MP.hydrate = (slug, app) => {
  const page = document.body.dataset.page;

  /* KPIs */
  const kpiNodes = document.querySelectorAll("[data-kpis]");
  kpiNodes.forEach((box) => {
    const rows = DATA.kpis(slug);
    box.classList.add("grid", "grid--kpis");
    rows.forEach((r) => {
      const [label, value, delta, dir] = r;
      const el = document.createElement("div");
      el.className = "card";
      el.innerHTML =
        `<div class="kpi"><span class="kpi__value">${MP.esc(value)}</span>` +
        `<span class="kpi__label">${MP.esc(label)}</span>` +
        (delta ? `<span class="kpi__delta kpi__delta--${dir === "down" ? "down" : "up"}">${MP.esc(delta)}</span>` : "") +
        `</div>`;
      box.appendChild(el);
    });
  });

  /* Tablas */
  document.querySelectorAll("[data-table]").forEach((wrap) => {
    const name = wrap.dataset.table;
    const t = (DATA.tables || {})[name];
    if (!t) return;
    const table = document.createElement("table");
    const thead = `<thead><tr>${t.cols.map((c) => `<th>${MP.esc(c)}</th>`).join("")}</tr></thead>`;
    const tb = t.items
      .map((row) => `<tr>${row.map((c) => `<td>${MP.esc(c)}</td>`).join("")}</tr>`)
      .join("");
    table.innerHTML = thead + `<tbody>${tb}</tbody>`;
    wrap.appendChild(table);
  });

  /* Tarjetas de catálogo / blog / etc. */
  document.querySelectorAll("[data-grid]").forEach((grid) => {
    const name = grid.dataset.grid;
    const items = (DATA.grids || {})[name];
    grid.classList.add("grid", "grid--cards");
    (items || []).forEach((it) => {
      const card = document.createElement("article");
      card.className = "card";
      if (it.img) card.innerHTML += `<img src="${it.img}" alt="" loading="lazy" />`;
      card.innerHTML += `<h3 class="card__title">${MP.esc(it.title)}</h3>`;
      if (it.desc) card.innerHTML += `<p class="card__sub">${MP.esc(it.desc)}</p>`;
      if (it.price) card.innerHTML += `<p data-style="margin-top:.4rem;font-weight:800">${MP.esc(it.price)}</p>`;
      if (it.date) card.innerHTML += `<p class="card__sub">${MP.esc(it.date)}</p>`;
      if (it.excerpt) card.innerHTML += `<p class="card__sub">${MP.esc(it.excerpt)}</p>`;
      if (it.link) card.innerHTML += `<p data-style="margin-top:.5rem"><a href="${MP.esc(it.link)}">Ver más →</a></p>`;
      card.style.display = "grid";
      card.style.gap = ".3rem";
      grid.appendChild(card);
    });
  });

  /* Barra simple de barras para la serie de ingresos */
  document.querySelectorAll("[data-chart]").forEach((box) => {
    const name = box.dataset.chart;
    const values = (DATA.series || {})[name] || [];
    const max = Math.max(...values, 1);
    const bars = values
      .map(
        (v, i) =>
          `<div data-style="display:grid;gap:.2rem;align-items:end;text-align:center">` +
          `<div data-style="height:${Math.round((v / max) * 140)}px;background:var(--primary);border-radius:3px 3px 0 0" title="${v}"></div>` +
          `<span data-style="font-size:.6rem;color:var(--muted-foreground)">${MP.esc(DATA.months[i] || i + 1)}</span></div>`
      )
      .join("");
    box.innerHTML = `<div data-style="display:flex;gap:.4rem;align-items:flex-end;min-height:170px">${bars}</div>`;
  });

  /* Tabs simples */
  document.querySelectorAll(".tabs [role='tab']").forEach((tab) => {
    tab.addEventListener("click", () => {
      MP.$$(".tabs [role='tab']").forEach((t) => (t.dataset.selected = t === tab ? "true" : "false"));
      MP.$$("[role='tabpanel']").forEach((p) => (p.hidden = p.id !== tab.getAttribute("aria-controls")));
    });
  });

  void app;
};

MP.initForms = () => {
  const loginForm = MP.$("#login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const role = loginForm.querySelector("[name='role']")?.value || "cliente";
      MP.redirectFor({ role, email: loginForm.querySelector("[name='email']")?.value || "demo@" + role + ".local" });
    });
  }
  const registerForm = MP.$("#register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      MP.redirectFor({ role: "cliente", email: registerForm.querySelector("[name='email']")?.value || "nuevo@cliente.local" });
    });
  }
  const asistenteBox = MP.$("#asistente-result");
  MP.$("#asistente-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = MP.$("#asistente-input");
    const q = input.value.trim();
    if (!asistenteBox) return;
    const mock = { data: { role: "assistant", content: `Respuesta demo sobre "${q}". Conecte el backend (app.ai.router) para respuestas reales.` } };
    const env = await MP.api.post("/ai/chat", { messages: [{ role: "user", content: q }] }).catch(() => null);
    const content = env && !env.offline && env.json ? env.json.data?.content : mock.data.content;
    asistenteBox.insertAdjacentHTML("afterbegin",
      `<div class="card" data-style="margin-bottom:.6rem"><strong>Tú:</strong> ${MP.esc(q)}<br/><strong>Asistente:</strong> ${MP.esc(content)}</div>`);
    input.value = "";
  });
};