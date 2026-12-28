import { test, expect, Page } from "@playwright/test";
async function choose(
  page: Page,
  root: Page | import("@playwright/test").Locator,
  label: string,
  key: string,
) {
  await root.getByRole("combobox", { name: label, exact: true }).click();
  await page
    .locator('[role="option"][data-key=' + JSON.stringify(key) + "]")
    .click();
}
async function sign(page: Page) {
  page.on("pageerror", (e) => console.error(e));
  await page.goto("/login");
  await page.getByText("Welcome to Carve.").waitFor();
  await page
    .getByRole("button", { name: "Sign in with Microsoft 365" })
    .click();
  await page.getByText("Today’s priorities").waitFor();
}
async function change(page: Page, name: string) {
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByText("Switch demo user").click();
  await page.getByRole("option").filter({ hasText: name }).first().click();
  await page.waitForLoadState("domcontentloaded");
}
async function shot(page: Page, name: string, width: number) {
  await page.setViewportSize({ width, height: width === 1920 ? 1080 : 844 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: "screens/" + name + width + ".png" });
  expect
    .soft(await page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(width);
}
test("sign in, HR and logout", async ({ page }) => {
  await page.goto("/login");
  await shot(page, "login", 1366);
  await shot(page, "login", 390);
  await sign(page);
  await page.reload();
  await page.getByText("Today’s priorities").waitFor();
  await shot(page, "employee", 390);
  await change(page, "Ananya Rao");
  await page.getByText("HR Dashboard").waitFor();
  for (const w of [1920, 1366, 768, 390, 320]) await shot(page, "hr", w);
  await page.getByPlaceholder("Search employees").fill("Priya Raman");
  await page.getByText("All Employees · 1", { exact: true }).waitFor();
  await page
    .getByRole("button", { name: "Details", exact: true })
    .first()
    .click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByText("Sign out").click();
  await page.waitForURL("/");
  await page.goBack();
  await expect(page.getByText("HR Dashboard")).toHaveCount(0);
});
test("views and access", async ({ page }) => {
  await sign(page);
  await change(page, "Dev Shah");
  await page.getByText("Team Lead Dashboard").waitFor();
  await choose(page, page, "Switch view", "Employee");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/admin");
  await page.getByText("Access unavailable").waitFor();
});
test("attendance and time", async ({ page }) => {
  await sign(page);
  await page.getByText("Check in", { exact: true }).click();
  await page.getByText("Check out", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Check out", { exact: true }).click();
  await page.getByText("Day complete").waitFor();
  await page.goto("/my-zone");
  await page.getByText("Today", { exact: true }).click();
  await page.getByPlaceholder("Description").first().fill("Study");
  await page.getByText("Add row").click();
  await page.getByPlaceholder("Description").last().fill("Review");
  await page.getByText("Save timesheet").click();
  await page.getByText("Timesheet saved").waitFor();
  await page.reload();
  await expect(page.getByPlaceholder("Description").last()).toHaveValue(
    "Review",
  );
});
test("approval, correction and workbook", async ({ page }) => {
  await sign(page);
  await change(page, "Meera Nair");
  await page.getByText("Manager Dashboard").waitFor();
  await page.goto("/approvals");
  await page
    .getByRole("button", { name: "Approve", exact: true })
    .first()
    .click();
  await page.getByText("Decision recorded").waitFor();
  await change(page, "Ananya Rao");
  await page.getByText("HR Dashboard").waitFor();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).first().click();
  const d = await file;
  expect(d.suggestedFilename()).toBe("Attendance.xlsx");
  await d.saveAs("test-results/attendance.xlsx");
  await page.goto("/approvals");
  await page
    .getByRole("button", { name: "Approve", exact: true })
    .first()
    .click();
  await page.getByText("Decision recorded").waitFor();
  await change(page, "Priya Raman");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/profile");
  await page.getByText(/Pune, India/).waitFor();
  await page.goto("/my-zone?tab=Leaves");
  await page
    .locator("[data-slot=badge]")
    .filter({ hasText: "Approved" })
    .waitFor();
});
test("lead review and QA", async ({ page }) => {
  await sign(page);
  await change(page, "Dev Shah");
  await page.getByText("Team Lead Dashboard").waitFor();
  await page.getByText("Submit rating").first().click();
  await page.getByLabel("Score").fill("4.5");
  await page.getByLabel("Achievements").fill("Released on time");
  await page.getByLabel("Feedback").fill("Great work");
  await page.getByText("Save", { exact: true }).click();
  await page.getByText("Rating submitted").waitFor();
  await page.goto("/projects?tab=Bugs");
  await page.getByText("Create fix task").click();
  await page.getByText("Changes saved").waitFor();
  await expect(page.getByText("Create fix task")).toHaveCount(0);
  await page.getByText("Verify & resolve").click();
  await page.getByText("Reopen").waitFor();
  await change(page, "Priya Raman");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/my-zone?tab=Resource%20Rating");
  await page.getByText(/Great work/).waitFor();
});
test("admin, CEO and empty state", async ({ page }) => {
  await sign(page);
  await change(page, "Ishan Sen");
  await page.getByText("Admin Dashboard").waitFor();
  await page.goto("/admin");
  await page.getByPlaceholder("Search name, email or ID").fill("Neha");
  await expect(page.getByRole("button", { name: "Edit user" })).toHaveCount(1);
  await page.getByText("Edit user").first().click();
  const form = page.getByRole("dialog");
  await choose(page, form, "Team Lead", "Yes");
  await choose(page, form, "Default", "Team Lead");
  await form.getByText("Review changes").click();
  await form.getByText("Confirm changes").click();
  await form.waitFor({ state: "hidden" });
  await change(page, "Neha Roy");
  await page.getByText("No teams assigned").waitFor();
  await choose(page, page, "Switch view", "Employee");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/projects");
  await page.getByText("No active project", { exact: true }).waitFor();
  await change(page, "Vikram Bhat");
  await page.getByText("CEO Dashboard").waitFor();
  await page.getByText("Assign follow-up").first().click();
  await form.getByLabel("Action").fill("Check budget");
  await form.getByText("Save", { exact: true }).click();
  await page.getByText("Follow-up assigned").waitFor();
  await change(page, "Meera Nair");
  await page.getByText("Check budget").waitFor();
});
test("keyboard move, error retry, empty answer and reset", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await sign(page);
  await page.goto("/projects?tab=Task%20board");
  await page.getByText("Move", { exact: true }).first().press("Enter");
  await page.getByRole("menuitem", { name: "Done" }).press("Enter");
  await page.getByText("Task moved").waitFor();
  await shot(page, "dark", 844);
  await page.goto("/assistant");
  await page.getByPlaceholder("Ask CARVE").fill("weather");
  await page.getByPlaceholder("Ask CARVE").press("Enter");
  await page.getByText(/Try a sample/).waitFor();
  await page.goto("/settings");
  await page.getByText("Simulate failed save").click();
  await choose(page, page, "Appearance", "Light");
  await page.getByText(/Simulated failure/).waitFor();
  await choose(page, page, "Appearance", "Light");
  await page.getByText("Preference saved").waitFor();

  await page.getByText("Reset demo data").click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.getByText("Welcome to Carve.").waitFor();
});
test("new partial leave, conflict and declined reason", async ({ page }) => {
  await sign(page);
  await page.goto("/my-zone?tab=Leaves");
  const form = page.getByRole("dialog");
  async function apply() {
    await page.getByRole("button", { name: "Apply for leave" }).click();
    await form.getByLabel("From", { exact: true }).fill("2030-01-08");
    await form.getByLabel("To", { exact: true }).fill("2030-01-08");
    await choose(page, form, "Duration", "Half day");
    await form.getByLabel("Reason").fill("Appointment");
    await form.getByText("Save", { exact: true }).press("Enter");
  }
  await apply();
  await page.getByText("Application submitted").waitFor();
  await form.waitFor({ state: "hidden" });
  await apply();
  await page.getByText("Overlapping request").waitFor();
  await page.keyboard.press("Escape");
  await change(page, "Meera Nair");
  await page.getByText("Manager Dashboard").waitFor();
  await page.goto("/approvals");
  await page.getByText("Decline", { exact: true }).first().click();
  await form.getByLabel("Reason").fill("Team coverage");
  await form.getByText("Save", { exact: true }).click();
  await page.getByText("Decision recorded").waitFor();
  await change(page, "Priya Raman");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/my-zone?tab=Leaves");
  await page.getByText(/Team coverage/).waitFor();
});
test("team reassignment and removed project search scope", async ({ page }) => {
  await sign(page);
  const form = page.getByRole("dialog");
  async function admin() {
    await change(page, "Ishan Sen");
    await page.getByText("Admin Dashboard").waitFor();
  }
  async function confirmEdit() {
    await form.getByText("Review changes").click();
    await form.getByText("Confirm changes").click();
    await form.waitFor({ state: "hidden" });
  }
  async function role(grant: boolean) {
    await page.goto("/admin");
    await page.getByPlaceholder("Search name, email or ID").fill("Neha Roy");
    await expect(page.getByRole("button", { name: "Edit user" })).toHaveCount(
      1,
    );
    await page.getByRole("button", { name: "Edit user" }).first().click();
    await choose(page, form, "Team Lead", grant ? "Yes" : "No");
    await choose(page, form, "Default", grant ? "Team Lead" : "Employee");
    await confirmEdit();
  }
  async function assign(id: string) {
    await page.goto("/admin?tab=Teams");
    await page.getByText("Edit team").first().click();
    await choose(page, form, "Lead", id);
    await confirmEdit();
  }
  await admin();
  await role(true);
  await assign("C1009");
  await change(page, "Neha Roy");
  await page.getByText("Team Lead Dashboard").waitFor();
  await expect(page.getByLabel("Team", { exact: true })).toHaveAttribute(
    "data-key",
    "T1",
  );
  await admin();
  await assign("C1002");
  await role(false);
  await change(page, "Neha Roy");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/dashboard/team-lead");
  await page.getByText("Access unavailable").waitFor();
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Search…").fill("Atlas");
  await page.getByText("No matches").waitFor();
});
test("touch board and QA report", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    baseURL: process.env.CARVE_URL || "http://localhost:3000",
  });
  await sign(page);
  await page.goto("/projects?tab=Task%20board");
  await page.getByText("Move", { exact: true }).first().tap();
  await page.getByRole("menuitem", { name: "Done" }).tap();
  await page.getByText("Task moved").waitFor();
  await change(page, "Kavya Das");
  await page.getByText("Today’s priorities").waitFor();
  await page.goto("/projects?tab=Bugs");
  await page.getByRole("button", { name: "Report bug" }).tap();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill("Touch regression");
  await form.getByText("Save", { exact: true }).tap();
  await page.getByText("Touch regression").waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.screenshot({ path: "screens/landscape.png" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(844);
  await page.close();
});
