import { test, expect } from "@playwright/test";
test("Attendance report ranges, filters, row actions, export and missed punches", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date(2026, 11, 18, 14));
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.goto("/dashboard/employee", {timeout:30000});
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Attendance report");
  await expect(p.locator("main h1")).toHaveText("Attendance report");
  await expect(p.locator(".ar-pages")).toContainText("1–5 of 14 days");
  await expect(p.locator(".action-summary div").last()).toContainText("0");
  await click("Next page");
  await expect(p.locator(".ar-pages")).toContainText("6–10");
  await p.getByRole("combobox", { name: "Work location" }).click();
  await p.getByRole("option", { name: "WFH" }).click();
  await expect(p.locator(".ar-pages")).toContainText("1–2 of 2");
  await p.locator(".ar-table .more").first().click();
  await p.getByRole("menuitem", { name: "View details" }).click();
  await expect(p.getByRole("dialog")).toContainText("WFH");
  await p.keyboard.press("Escape");
  const download = p.waitForEvent("download");
  await click("Export Excel");
  expect((await download).suggestedFilename()).toMatch(/xlsx$/);
  await click("Report date range");
  await click("This week");
  await expect(p.locator(".ar-pages")).toContainText("1–5 of 5");
  await p.getByRole("switch").click();
  await expect(p.getByText("No matching records")).toBeVisible();
  await expect(p.getByRole("button", { name: "Back to home" })).toHaveCount(0);
  await click("Home");
  await click("Attendance");
  await expect(p.locator("main h1")).toHaveText("Attendance report");
  await p.goto("/dashboard/employee?page=attendance-details");
  await expect(p.locator("main h1")).toHaveText("Attendance report");
  await expect(p.getByText("Daily view")).toHaveCount(0);
  await p.clock.setFixedTime(new Date(2026, 11, 21, 12));
  await p.goto("/dashboard/employee?page=attendance-report");
  await p.getByRole("switch").click();
  await expect(p.locator(".ar-table")).toContainText("Missing check-out");
  await p.setViewportSize({ width: 320, height: 680 });
  await expect(p.locator(".ar-table")).toContainText("Not checked in");
  expect(
    await p.locator("main").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
});
