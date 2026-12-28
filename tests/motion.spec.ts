import { test, expect } from "@playwright/test";

test("sidebar, animated tabs, copy and selection use workspace records", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          sessionStorage.setItem("test-copy", text);
        },
      },
    });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1004", role: "HR" }),
    ),
  );
  await page.goto("/people");
  const nav = page.locator("aside nav");
  await nav.getByLabel("Dashboard", { exact: true }).hover();
  const highlight = nav.locator('[data-slot="motion-highlight"]');
  await expect(highlight).toBeVisible();
  const y = (await highlight.boundingBox())!.y;
  await nav.getByLabel("People", { exact: true }).hover();
  await expect
    .poll(async () => (await highlight.boundingBox())?.y)
    .toBeGreaterThan(y);
  await nav.getByLabel("Toggle People links").click();
  await expect(nav.getByText("Assets")).toBeVisible();
  await page.getByRole("checkbox").first().click();
  await page.getByLabel("Clear selection").click();
  await expect(page.getByRole("checkbox").first()).not.toBeChecked();
  await page.getByRole("tab", { name: "Assets" }).click();
  await expect(page.getByRole("tab", { name: "Assets" })).toHaveAttribute(
    "data-state",
    "active",
  );
  await page.getByLabel("Theme", { exact: true }).click();
  await nav.getByLabel("My Profile", { exact: true }).click();
  const copy = page.getByLabel("Copy email");
  await expect(copy).toHaveAttribute("data-slot", "copy-button");
  await copy.click();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("test-copy")))
    .toMatch(/@carve\.example/);
  await page.getByLabel("Toggle sidebar", { exact: true }).click();
  await nav.getByLabel("Dashboard", { exact: true }).hover();
  await expect(
    page.getByText("Dashboard", { exact: true }).last(),
  ).toBeVisible();
  await page.getByLabel("Notifications", { exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
