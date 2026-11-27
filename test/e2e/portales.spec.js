// E2E de portales (indice y portal titular).
"use strict";

const { test, expect } = require("@playwright/test");

test("el indice de portales muestra los roles", async ({ page }) => {
  await page.goto("/portales/");
  await expect(page.locator("body")).toContainText(/portales|portal/i);
  const enlaces = page.locator('a[href*="portal-"]');
  expect(await enlaces.count()).toBeGreaterThanOrEqual(9);
});

test("el portal titular carga sus KPIs desde la API", async ({ page }) => {
  await page.goto("/portales/portal-titular.html");
  await page.locator("input[type=email]").fill("demo@mrwuauwuau.com");
  await page.locator("input[type=password]").fill("wuau123");
  await page.locator(".lgo").click();
  await expect(page.locator(".side")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".stats .stat").first()).toBeVisible({ timeout: 15000 });
});
