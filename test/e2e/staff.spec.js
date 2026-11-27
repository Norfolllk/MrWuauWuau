// E2E del Staff PWA (login por PIN y vista de pedidos).
"use strict";

const { test, expect } = require("@playwright/test");

test("el staff entra con PIN y ve sus pedidos", async ({ page }) => {
  await page.goto("/mobile/");
  await page.locator("#l-n").fill("Staff Prueba");
  await page.locator("#l-p").fill("7391");
  await page.locator("#f-login button[type=submit]").click();

  await expect(page.locator("#app")).toContainText(/Pedidos|Preparando|Listo|Entregar/i, { timeout: 15000 });
});
