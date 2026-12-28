import { test, expect } from "@playwright/test";
test("Employee performance reports", async ({ page: p }) => {
  test.setTimeout(150000);
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.goto("/dashboard/employee?page=recognition");
  const main = p.locator("main");
  const open = async (name: string) => {
    await p.locator("aside").getByRole("button", { name, exact: true }).click();
    await expect(main.locator("h1")).toHaveText(name);
  };
  await expect(p.locator(".praise")).toHaveCount(6, { timeout: 30000 });
  await main.getByRole("tab", { name: /Client/ }).click();
  await expect(p.locator(".praise")).toHaveCount(3);
  await main.getByPlaceholder("Search praise").fill("Maya");
  await expect(p.locator(".praise")).toHaveCount(1);
  await open("Resource Ratings");
  await p.locator(".rp-months button").nth(2).click();
  await expect(p.locator(".rp-content b")).toHaveText("GA4");
  await main.getByText("View grade definitions").click();
  await expect(p.getByRole("dialog")).toContainText("Below expectations");
  await p.keyboard.press("Escape");
  await open("Work & Capacity");
  await main.getByRole("button", { name: "Next page" }).click();
  await expect(main.locator("footer")).toContainText("5–8");
  await main.getByPlaceholder("Search entries").fill("Login API");
  await expect(p.locator(".rp-list")).toContainText("Login API");
  await main.getByRole("tab", { name: "Chart" }).click();
  await expect(main.locator(".rp-bars")).toBeVisible();
  await open("MRR & Allocation");
  await p.locator(".rp-bars button").nth(2).click();
  await expect(p.locator(".rp-ring")).toHaveText("95%");
  await main.getByRole("tab", { name: "Table" }).click();
  const file = p.waitForEvent("download");
  await main.getByText("Export Excel").click();
  expect((await file).suggestedFilename()).toMatch(/xlsx/i);
  await p.setViewportSize({ width: 320, height: 670 });
  await expect(p.locator(".rp-mobile")).toBeVisible();
  await expect(p.locator(".rp-mobile")).toContainText("Dec");
});
