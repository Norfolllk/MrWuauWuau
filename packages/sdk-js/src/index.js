// @mrwuau/sdk-js - cliente HTTP minimo del API (ESM).
export function crearCliente({ base = "", token = null } = {}) {
  async function pedir(metodo, ruta, cuerpo) {
    const headers = { Accept: "application/json" };
    if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(base + ruta, { method: metodo, headers, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const e = new Error((json && (json.error || json.message)) || `HTTP ${res.status}`);
      e.status = res.status;
      throw e;
    }
    return json && Object.prototype.hasOwnProperty.call(json, "data") ? json.data : json;
  }
  return {
    health: () => pedir("GET", "/api/v1/health"),
    menu: () => pedir("GET", "/api/v1/tienda/menu"),
    catalogo: () => pedir("GET", "/api/public/catalogo"),
    crearPedido: (body) => pedir("POST", "/api/public/pedidos", body),
    seguimiento: (codigo) => pedir("GET", "/api/public/seguimiento/" + encodeURIComponent(codigo)),
    portal: (rol) => pedir("GET", "/api/public/portal/" + encodeURIComponent(rol)),
    loginAdmin: (usuario, password) => pedir("POST", "/api/auth/admin", { usuario, password })
  };
}
