import { test, expect } from "@playwright/test";

test("A fresh visit opens Employee in dark mode and respects a later theme choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard\/employee$/, { timeout: 30000 });
  await expect(page.getByText("Good afternoon, Giri")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/, { timeout: 15000 });
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Welcome to Carve.")).toBeVisible();
});
