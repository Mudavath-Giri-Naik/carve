import { test, expect } from "@playwright/test";
test("Employee home keeps the linked demo consistent across screen sizes", async ({
  page: p,
}) => {
  p.setDefaultTimeout(6000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.clock.setFixedTime(new Date(2026, 11, 18, 13));
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.goto("/dashboard/employee");
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const select = async (name: string, value: string) => {
    await p.getByRole("combobox", { name, exact: true }).click();
    await p.getByRole("option", { name: value, exact: true }).click();
  };
  await expect(p.getByText("Good afternoon, Giri")).toBeVisible({
    timeout: 25000,
  });
  await button("Check out").click();
  await button("Confirm check out").click();
  await p.reload();
  await expect(p.getByText("Checked out")).toBeVisible({ timeout: 15000 });
  await p.locator(".priority").first().click();
  await button("Add entry").click();
  await button("Save timesheet").click();
  const tab = async (name: string) =>
    p.getByRole("tab", { name, exact: true }).click();
  await expect(p.getByText("39h / 40h", { exact: true })).toBeVisible();
  await button("View project").click();
  for (const t of ["My time by category · 81h", "Team time by category · 641h"])
    await expect(p.getByText(t, { exact: false }).first()).toBeVisible();
  await tab("My Performance");
  await expect(p.locator(".matrix tbody tr").first()).toContainText("153");
  await tab("Overview");
  await p.locator(".priority").first().click();
  await button("Complete task").click();
  await tab("Project Performance");
  await expect(p.locator(".through [data-lit=true]")).toContainText("10 / 12");
  await tab("Overview");
  await p.locator(".priority").first().click();
  await button("Resolve action").click();
  await expect(p.getByText("All caught up")).toBeVisible();
  await button("View performance").click();
  await p.getByRole("tab", { name: "Chart" }).click();
  await select("Performance metric", "MRR (₹ lakh)");
  await p.getByRole("tab", { name: "Table" }).click();
  await select("Financial year", "FY 2025–26");
  await tab("Project Performance");
  await select("Project", "Nova Commerce");
  await button("Select sprint 1").click();
  await button("Inspect team").click();
  await expect(p.getByText("Sprint health")).toBeVisible();
  await p.keyboard.press("Escape");
  await button("Notifications").click();
  await p.getByText(/Mark all as read/).click();
  await expect(p.locator(".dot")).toHaveCount(0);
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Search CARVE…").fill("Beacon");
  await p.keyboard.press("Enter");
  await expect(p.locator(".project-strip [aria-pressed=true]")).toContainText(
    "Beacon",
  );
  await button("Toggle sidebar").click();
  await expect(p.locator(".employee-home")).toHaveAttribute(
    "data-rail",
    "true",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await button("Toggle sidebar").click();
  await p.getByRole("dialog").getByText("My Tasks").click();
  await expect(p.getByRole("main").getByText("Session timeout")).toBeVisible();
  await button("Toggle sidebar").click();
  await p.getByRole("dialog").getByText("Home", { exact: true }).click();
  await tab("My Performance");
  await button("Previous month").click();
  await button("Full table").click();
  await expect(p.locator(".matrix")).toBeVisible();
  await expect(p.locator("html")).toHaveClass(/dark/);
  await button("Theme").click();
  await expect(p.locator("html")).not.toHaveClass(/dark/);
  expect(errors).toEqual([]);
});
