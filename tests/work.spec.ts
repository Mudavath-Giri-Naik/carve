import { test, expect } from "@playwright/test";
test("employee project goals, task changes, action editing and export", async ({
  page: p,
}) => {
  p.setDefaultTimeout(10000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.goto("/dashboard/employee?page=my-projects");
  const click = async (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  const tab = async (name: string) =>
    p.getByRole("tab", { name, exact: true }).click();
  const menu = async (name: string) =>
    p.getByRole("menuitem", { name, exact: true }).click();
  await tab("All goals");
  await expect(p.locator("button.goal-row")).toHaveCount(24);
  await p.getByPlaceholder("Search goals").fill("Authentication");
  await expect(p.locator("button.goal-row")).toHaveCount(1);
  await tab("Team performance");
  await expect(p.locator(".team-row")).toHaveCount(8);
  await p.getByRole("tab", { name: /Bugs/ }).click();
  await expect(p.locator(".bug-row")).toHaveCount(3);
  await tab("Task board");
  await click("View my tasks");
  await click("Options for AP-124");
  await menu("Move to In progress");
  await expect(p.locator(".lane").nth(1)).toContainText("Password reset");
  await click("List");
  await p.getByPlaceholder("Search tasks").fill("AP-124");
  await expect(p.locator(".task-row")).toHaveCount(1);
  await click("Action Items");
  await click("Add action item");
  await p.getByLabel("Action item", { exact: true }).fill("Check web release");
  await click("Save action");
  await p
    .getByPlaceholder("Search title, project, task or owner")
    .fill("Check web");
  await expect(p.locator(".action-row")).toHaveCount(2);
  await click("Options for Check web release");
  await menu("Edit");
  await p.getByLabel("Action item", { exact: true }).fill("Check web approval");
  await click("Save action");
  await p.getByLabel("Select page").check();
  await click("Complete selected (1)");
  await expect(p.locator(".action-row").last()).toContainText("Completed");
  const file = p.waitForEvent("download");
  await click("Export Excel");
  expect((await file).suggestedFilename()).toMatch(/xlsx$/);
  await p.reload();
  await expect(
    p.getByText("Check web approval", { exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
