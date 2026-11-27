// E2E del panel de administracion (login + resumen).
"use strict";

const { test, expect } = require("@playwright/test");

test("el administrador entra al panel y ve el resumen", async ({ page }) => {
  await page.goto("/login.html");
  await page.locator("#nombre").fill("admin");
  await page.locator("#clave").fill("1234");
  await page.locator('form#loginForm button[type="submit"]').click();

  await page.waitForURL("**/panel/", { timeout: 15000 });
  await expect(page.locator(".side")).toBeVisible();
  await expect(page.locator(".side")).toContainText(/Resumen/i);
  await expect(page.locator("main")).toContainText(/Pedidos|Ventas|Resumen/i);
});

test("el panel muestra pedidos y permite abrir el listado", async ({ page }) => {
  await page.goto("/login.html");
  await page.locator("#nombre").fill("admin");
  await page.locator("#clave").fill("1234");
  await page.locator('form#loginForm button[type="submit"]').click();
  await page.waitForURL("**/panel/", { timeout: 15000 });

  await page.getByRole("button", { name: /Pedidos/i }).first().click();
  await expect(page.locator(".tabs")).toBeVisible();
});
