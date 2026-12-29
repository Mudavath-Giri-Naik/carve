import { test, expect } from "@playwright/test";
test("Employee time edits, export and request filters", async ({ page: p }) => {
  test.setTimeout(120000);
  p.setDefaultTimeout(9000);
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.clock.setFixedTime(new Date(2026, 11, 18, 13));
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.goto("/dashboard/employee?page=timesheets");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await expect(p.locator(".time-donut")).toHaveText("110h", { timeout: 30000 });
  await click("Edit entries");
  await p.getByLabel("Hours spent", { exact: true }).first().fill("5");
  await click("Save timesheet");
  await expect(p.locator(".time-donut")).toHaveText("111h");
  await p.getByRole("tab", { name: "List" }).click();
  await p.getByRole("tab", { name: "Calendar" }).click();
  await click("Attendance");
  const download = p.waitForEvent("download");
  await click("Export Excel");
  expect((await download).suggestedFilename()).toMatch(/xls|csv/i);
  await expect(p.locator("main h1")).toHaveText("Attendance report");
  await click("Leaves & WFH");
  await p.getByPlaceholder("Search reason or date").fill("Family");
  await expect(p.getByText("Showing 1 requests")).toBeVisible();
  await click("Request WFH");
  const dialog = p.getByRole("dialog");
  await dialog.getByLabel("From").fill("2030-01-08");
  await dialog.getByLabel("To", { exact: true }).fill("2030-01-08");
  await dialog.getByLabel("Reason").fill("Home delivery");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(p.getByText("Home delivery")).toBeVisible();
});

test("Local day, leave, hours and month navigation", async ({ page: p }) => {
  await p.clock.setFixedTime(new Date(2026, 11, 29, 12));
  await p.goto("/dashboard/employee?page=timesheets");
  const current = p.locator('[aria-current="date"]');
  await expect(current).toHaveAttribute("aria-pressed", "true", {
    timeout: 30000,
  });
  await expect(current).toContainText("29");
  const leave = p.locator('.month-days [data-kind="Leave"]').first();
  await leave.click();
  await expect(current).toHaveAttribute("aria-pressed", "false");
  await expect(p.locator(".selected-day small")).toHaveText("Leave");
  const background = (el: Element) => getComputedStyle(el).backgroundColor;
  await expect(leave.evaluate(background)).resolves.not.toEqual(
    await p
      .locator('.month-days [data-kind="Worked"]')
      .first()
      .evaluate(background),
  );
  await p.getByRole("button", { name: "Next month" }).click();
  await expect(p.locator(".time-tools h2")).toHaveText("January 2027");
  await p.getByRole("button", { name: "Today", exact: true }).click();
  await expect(current).toHaveAttribute("aria-pressed", "true");
  await p.getByRole("tab", { name: "List" }).click();
  await expect(current).toBeInViewport();
});
