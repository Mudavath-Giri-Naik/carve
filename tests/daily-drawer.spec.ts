import { test, expect } from "@playwright/test";
test("Mobile timesheet keeps separate drafts and saves hours and descriptions", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date(2026, 11, 18, 13));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/dashboard/employee?page=timesheets");
  const dlg = p.getByRole("dialog", { name: "Daily timesheet" });
  const click = (name: string) =>
    dlg.getByRole("button", { name, exact: true }).click();
  const edit = () => p.getByRole("button", { name: "Edit entries" }).click();
  await edit();
  await expect(dlg).toBeVisible();
  await expect(dlg.locator(".dt-total")).toContainText("06:00");
  await click("Timesheet summary");
  await expect(dlg.locator(".dt-summary")).toContainText("Atlas Portal");
  await click("Timesheet summary");
  await click("Duplicate entry 1");
  await expect(dlg.locator(".dt-total")).toContainText("10:00");
  await click("Delete entry 3");
  await expect(dlg.locator(".dt-cards section")).toHaveCount(2);
  await click("Edit entry 1");
  await dlg.getByLabel("Description").fill("Mobile QA notes");
  const spent = dlg.getByLabel("Hours spent");
  await spent.fill("23:00");
  await expect(
    dlg.getByRole("button", { name: "Save timesheet" }),
  ).toBeDisabled();
  await spent.fill("04:30");
  await click("Next day");
  await spent.fill("01:15");
  await click("Today");
  await expect(spent).toHaveValue("04:30");
  await expect(dlg.locator(".dt-week")).toContainText("39.75h");
  await click("Save 2 days");
  await expect(dlg).toBeHidden();
  await p.reload();
  await edit();
  await expect(dlg.getByLabel("Description")).toHaveValue("Mobile QA notes");
  await click("Next day");
  await expect(spent).toHaveValue("01:15");
  await click("Cancel");
  await expect(dlg).toBeHidden();
});
