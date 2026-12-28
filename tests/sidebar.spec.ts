import { test, expect } from "@playwright/test";
test("Employee grouped sidebar, project shortcuts, rail and drawer", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.goto("/dashboard/employee");
  const aside = p.locator("aside");
  const btn = (name: string) =>
    aside.getByRole("button", { name, exact: true });
  const menu = (name: string) => p.getByRole("menuitem", { name, exact: true });
  await expect(btn("My Projects")).toBeVisible({ timeout: 30000 });
  for (const width of [1366, 1280, 1440]) {
    await p.setViewportSize({ width, height: width === 1280 ? 720 : 768 });
    await expect
      .poll(() =>
        aside
          .locator("nav")
          .evaluate((el) => el.scrollHeight - el.clientHeight),
      )
      .toBeLessThanOrEqual(1);
  }
  await btn("Performance").click();
  await expect(btn("Recognition")).toBeHidden();
  await btn("Performance").click();
  await btn("Options for Nova Commerce").click();
  await menu("Unpin shortcut").click();
  await expect(btn("Nova Commerce")).toHaveCount(0);
  await btn("Restore shortcuts").click();
  await btn("Nova Commerce").click();
  await expect(p.locator(".project-strip [aria-pressed=true]")).toContainText(
    "Nova Commerce",
  );
  await p.keyboard.press("Control+b");
  await btn("Performance").click();
  await menu("Recognition").click();
  await expect(p.locator("main h1")).toHaveText("Recognition");
  await btn("Expand sidebar").click();
  await btn("Profile").click();
  await expect(menu("Logout")).toBeVisible();
  await p.keyboard.press("Escape");
  await btn("Switch workspace user").click();
  await expect(menu("Switch demo user")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("button", { name: "Toggle sidebar" }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Timesheets" })
    .click();
  await expect(p.locator("main h1")).toHaveText("Timesheets");
});
