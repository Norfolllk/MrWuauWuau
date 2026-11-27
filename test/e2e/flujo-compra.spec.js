// E2E del flujo de compra (Playwright). Requiere la app servida en baseURL.
"use strict";

const { test, expect } = require("@playwright/test");

test.describe("Tienda Mr. WuauWuau", () => {
  test("el catalogo renderiza productos y agrega al carrito", async ({ page }) => {
    await page.goto("/tienda/");

    const primeraTarjeta = page.locator("[data-product]").first();
    await expect(primeraTarjeta).toBeVisible({ timeout: 15000 });

    await page.locator('[data-action="add"]').first().click();
    await expect(page.locator("#ww-toasts")).toContainText(/Agregado al carrito/i, { timeout: 5000 });
  });

  test("el carrito conserva la linea y muestra el checkout", async ({ page }) => {
    await page.goto("/tienda/catalogo/");
    await expect(page.locator("[data-product]").first()).toBeVisible({ timeout: 15000 });
    await page.locator('[data-action="add"]').first().click();

    await page.goto("/tienda/carrito/");
    await expect(page.locator(".cart-row").first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#pay-submit")).toBeVisible();
    await expect(page.locator("#sum-total")).not.toHaveText("$0.00");
  });

  test("seguimiento muestra un pedido existente", async ({ page }) => {
    const respuesta = await page.request.get("/api/v1/tienda/pedidos?telefono=0991234567");
    const cuerpo = await respuesta.json();
    const pedido = (cuerpo.data.pedidos || []).find((p) => p.codigo === "WW-1027");
    expect(pedido).toBeTruthy();
    expect(pedido.token).toBeTruthy();
    await page.goto("/tienda/seguimiento.html?codigo=WW-1027&token=" + encodeURIComponent(pedido.token));
    await expect(page.locator("#track-result")).toContainText("WW-1027", { timeout: 15000 });
  });
});
