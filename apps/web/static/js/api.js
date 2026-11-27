/* API — cliente demo hacia el backend (opcional) con envelope {data}/{error}.
   Equivalente de frontend/src/services/api-client.ts + contracts Envelope.
   Sin backend levantado, cae a data.js (mock). */
const API_DEFAULT = "/api/v1";

MP.api = {
  base: () => localStorage.getItem("mp_api_base") || API_DEFAULT,

  async _call(method, path, body) {
    try {
      const res = await fetch(MP.api.base() + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { ok: res.ok, status: res.status, json: await res.json().catch(() => null) };
    } catch (err) {
      MP.debug("api fallback (sin backend): " + err.message);
      return { ok: false, offline: true };
    }
  },

  async get(path) { return this._call("GET", path); },
  async post(path, body) { return this._call("POST", path, body); },

  /* Helper para páginas: asiste al GET pero devuelve mock de DATA si offline o el backend 404 */
  async guard(path, fallback) {
    const out = await this.get(path);
    return out.offline || !out.ok ? { data: fallback } : out.json;
  },
};

window.MP = MP;