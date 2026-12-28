import { test, expect } from "@playwright/test";
test("My Info opens from both menus and keeps demo edits", async ({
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
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  const info = () => p.getByRole("menuitem", { name: "My Info" }).click();
  await click("Profile");
  await info();
  await expect(p.locator("main h1")).toHaveText("My Info");
  await click("Edit profile");
  await p.getByLabel("Preferred name", { exact: true }).fill("G");
  await p.getByLabel("Mobile", { exact: true }).fill("9876543210");
  await click("Save");
  await expect(p.getByText("••••• 43210", { exact: true })).toBeVisible();
  await p.reload();
  await expect(p.getByText("G", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await click("Request correction");
  await expect(p.getByLabel("Reason", { exact: true })).toBeVisible();
  await p.keyboard.press("Escape");
  await p.getByRole("tab", { name: "Skills & experience" }).click();
  await expect(p.getByText("TypeScript", { exact: true })).toBeVisible();
  await p.getByRole("tab", { name: "Documents" }).click();
  await p.getByRole("button", { name: "Preview" }).first().click();
  await expect(p.getByRole("dialog")).toContainText("Demo document");
  await p.keyboard.press("Escape");
  const file = p.waitForEvent("download");
  await p.getByRole("link", { name: "Download" }).first().click();
  expect((await file).suggestedFilename()).toBe("Sample CV.txt");
  await click("Home");
  await p.setViewportSize({ width: 320, height: 680 });
  await click("Account menu");
  await info();
  await expect(p.getByText("Giri Naik Mude")).toBeVisible();
  await expect(p.locator("main")).toHaveAttribute("data-page", "My Info");
});
