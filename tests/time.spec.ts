import { test, expect } from "@playwright/test";
test("Employee time edits, export and request filters", async ({ page: p }) => {
  test.setTimeout(120000);
  p.setDefaultTimeout(9000);
  await p.setViewportSize({ width: 1366, height: 768 });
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
  await p.getByLabel("Hours", { exact: true }).first().fill("5");
  await click("Save entries");
  await expect(p.locator(".time-donut")).toHaveText("111h");
  await p.getByRole("tab", { name: "List" }).click();
  await p.getByRole("tab", { name: "Calendar" }).click();
  await click("Attendance");
  const download = p.waitForEvent("download");
  await click("Export Excel");
  expect((await download).suggestedFilename()).toMatch(/xls|csv/i);
  await click("Previous week");
  await click("Next week");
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
