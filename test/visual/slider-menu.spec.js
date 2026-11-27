// Verificacion visual basica del slider de la tienda (Playwright).
// No compara contra una linea base (evita fallos por fuentes/entorno):
// valida estructura, cantidad y que las tarjetas tengan imagen y precio.
"use strict";

const { test, expect } = require("@playwright/test");

test("el slider principal muestra tarjetas completas", async ({ page }) => {
  await page.goto("/tienda/");

  const tarjetas = page.locator("#home-slider .product-card");
  await expect(tarjetas.first()).toBeVisible({ timeout: 15000 });
  expect(await tarjetas.count()).toBeGreaterThan(0);

  const primera = tarjetas.first();
  await expect(primera.locator(".product-card__media img:not(.product-card__logo)")).toHaveAttribute("src", /.+/);
  await expect(primera.locator(".product-card__price")).toContainText("$");
  await expect(primera.locator(".product-card__actions button")).toHaveCount(2);
});
