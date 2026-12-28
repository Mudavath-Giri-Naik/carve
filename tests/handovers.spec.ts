import { test, expect, Page } from "@playwright/test";
import { roles, home, Role, clock, shift } from "../domain/model";
const ids: Record<Role, number> = {
  Employee: 1001,
  "Team Lead": 1002,
  Manager: 1003,
  HR: 1004,
  CEO: 1005,
  Admin: 1006,
  "QA Engineer": 1007,
  Developer: 1008,
  "Resource Manager": 1013,
  "Delivery Manager": 1014,
  "Finance Manager": 1015,
  "Vice President": 1016,
};
test.beforeEach(async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/");
});
async function visit(p: Page, role: Role, url = home(role)) {
  await p.evaluate(
    (s) => sessionStorage.setItem("carve.v1", JSON.stringify(s)),
    { id: "C" + ids[role], role },
  );
  await p.goto(url);
  await expect(p.locator("main")).toBeVisible({ timeout: 30000 });
}
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).last();
async function fill(p: Page, fields: Record<string, string>) {
  for (const [key, v] of Object.entries(fields))
    await p.getByRole("dialog").last().getByLabel(key, { exact: true }).fill(v);
}
async function choose(p: Page, label: string, id: string) {
  await p.getByRole("combobox", { name: label, exact: true }).last().click();
  await p.locator("[role=option][data-key=" + JSON.stringify(id) + "]").click();
}
async function save(p: Page, text: string) {
  await button(p, "Save").click();
  await expect(p.getByText(text, { exact: true }).first()).toBeVisible({
    timeout: 15000,
  });
}
test("01 and 02 · assignment through QA and defect resolution", async ({
  page: p,
}) => {
  await visit(p, "Manager", "/projects?tab=Task%20board");
  await button(p, "Assign task").click();
  await fill(p, { Title: "Verify QR receipt", Hours: "3" });
  await choose(p, "Owner", "C1008");
  await choose(p, "QA tester?", "C1007");
  await save(p, "Changes saved");
  await visit(p, "Developer");
  await expect(p.getByText("Verify QR receipt")).toBeVisible();
  await visit(p, "Developer", "/projects?tab=Task%20board");
  for (const s of ["In Progress", "Done"]) {
    await p
      .getByText("Verify QR receipt", { exact: false })
      .first()
      .locator("..")
      .getByText("Move", { exact: true })
      .click();
    await p.getByRole("menuitem", { name: s }).click();
    await expect(p.getByText("Task moved").first()).toBeVisible();
    await p.waitForTimeout(500);
  }
  await visit(p, "QA Engineer", "/verification");
  await p
    .getByRole("row")
    .filter({ hasText: "Verify QR receipt" })
    .getByText("Raise bug")
    .click();
  await fill(p, {
    Title: "Missing receipt icon",
    Description: "Icon invisible",
    Steps: "Open order",
    Expected: "QR displayed",
    Actual: "Empty box",
  });
  await save(p, "Defect assigned");
  await visit(p, "Developer", "/fixes");
  await button(p, "Update fix").click();
  await choose(p, "Status", "Verification");
  await fill(p, { Resolution: "Updated SVG" });
  await save(p, "Fix updated");
  await visit(p, "QA Engineer", "/defects");
  await p
    .getByRole("row")
    .filter({ hasText: "Missing receipt icon" })
    .getByText("Inspect")
    .click();
  await button(p, "Review defect").click();
  await choose(p, "Status", "Resolved");
  await fill(p, { Remarks: "Verified in demo" });
  await save(p, "Changes saved");
  await p.reload();
  await expect(
    p.getByRole("row").filter({ hasText: "Missing receipt icon" }),
  ).toContainText("Resolved");
});
test("04 · logged task hours reach management", async ({ page: p }) => {
  await visit(p, "Manager", "/planning");
  const row = p.getByRole("row").filter({ hasText: "Atlas Checkout" });
  const hours = async () =>
    Number(await row.getByRole("cell").nth(6).innerText());
  const original = await hours();
  await visit(p, "Employee", "/my-zone?date=" + clock());
  await choose(p, "Project", "P1");
  await choose(p, "Goal", "atlas-access");
  await choose(p, "Task", "access-0");
  await p.getByPlaceholder("Description").fill("Pairing");
  await button(p, "Save timesheet").click();
  await p.getByText("Timesheet saved").waitFor();
  await visit(p, "Manager", "/planning");
  expect(await hours()).toBeCloseTo(original + 1);
});
test("05 · draft privacy and publication", async ({ page: p }) => {
  await visit(p, "Team Lead", "/workload");
  const evaluate = p
    .getByRole("row")
    .filter({ hasText: "Priya Raman" })
    .getByText("Evaluate");
  await evaluate.click();
  await fill(p, {
    Score: "4.8",
    Achievements: "Accessibility",
    Feedback: "Excellent communication",
  });
  await save(p, "Draft saved");
  await visit(p, "Employee", "/my-zone?tab=Resource%20Rating");
  await expect(p.getByText(/Excellent communication/)).toHaveCount(0);
  await visit(p, "Team Lead", "/workload");
  await evaluate.click();
  await choose(p, "Decision", "Submitted");
  await save(p, "Rating submitted");
  await visit(p, "Employee", "/my-zone?tab=Resource%20Rating");
  await expect(p.getByText(/Excellent communication/)).toBeVisible();
});
test("06 and 09 · HR onboarding, allocation and directory", async ({
  page: p,
}) => {
  await visit(p, "HR", "/employment");
  await button(p, "Add employee").click();
  await fill(p, {
    Name: "Demo Miller",
    Email: "demo@carve.example",
    Designation: "Analyst",
    Skills: "Testing",
  });
  await save(p, "Employment saved");
  await visit(p, "Resource Manager", "/allocations");
  await button(p, "Add allocation").click();
  await choose(p, "Person", "C2199");
  await button(p, "Review changes").click();
  await button(p, "Confirm changes").click();
  await p.getByText("Allocation saved").waitFor();
  await visit(p, "Manager", "/projects?tab=Task%20board");
  await button(p, "Assign task").click();
  await p.getByLabel("Owner", { exact: true }).click();
  await expect(p.getByRole("option", { name: "Demo Miller" })).toBeVisible();
  await visit(p, "CEO", "/workforce");
  await p.getByLabel("Search records").fill("Demo Miller");
  await expect(
    p.getByRole("row").filter({ hasText: "Demo Miller" }),
  ).toContainText("50");
});
test("08 · monthly override reaches credit, VP and CEO", async ({
  page: p,
}) => {
  await visit(p, "Finance Manager", "/billing");
  await p
    .getByRole("row")
    .filter({ hasText: "Atlas Checkout" })
    .getByText("Update billing")
    .click();
  await fill(p, { USD: "12345", Reference: "Test invoice" });
  await save(p, "Billing updated");
  await visit(p, "Employee");
  await expect(p.locator("main")).toContainText("9,876");
  for (const role of ["Vice President", "CEO"] as Role[]) {
    await visit(p, role, "/billing");
    await expect(
      p.getByRole("row").filter({ hasText: "Atlas Checkout" }),
    ).toContainText("12,345.00");
    await visit(p, role, "/compensation");
    await expect(p.getByText("Access unavailable")).toBeVisible();
  }
});
test("10 · module denial and role preview", async ({ page: p }) => {
  await visit(p, "Admin", "/access");
  await p.getByRole("checkbox", { name: "My attendance View" }).click();
  await p.getByText("Access updated").waitFor();
  await button(p, "Switch workspace user").click();
  await choose(p, "Preview role", "Employee");
  await expect(p.locator("main")).toHaveAttribute("data-role", "Employee");
  await expect(p.locator('aside a[href="/attendance"]')).toHaveCount(0);
  await p.goto("/attendance");
  await expect(p.getByText("Access unavailable")).toBeVisible();
});

test("03 · approved leave reaches attendance and staffing without double booking", async ({
  page: p,
}) => {
  const date = "2030-01-08";
  await visit(p, "Employee", "/my-zone?tab=Leaves");
  await button(p, "Apply for leave").click();
  await fill(p, { From: date, To: date, Reason: "Travel day" });
  await save(p, "Application submitted");
  const balance = await p
    .getByText(/available · .*booked/)
    .first()
    .innerText();
  await visit(p, "Manager", "/approvals");
  const item = p
    .locator("[data-records] > div")
    .filter({ hasText: "Travel day" });
  await item.getByText("Approve", { exact: true }).click();
  await p.getByText("Decision recorded").waitFor();
  await expect(item.getByText("Approve", { exact: true })).toHaveCount(0);
  await visit(p, "Employee", "/my-zone?tab=Leaves");
  await expect(p.getByText(/available · .*booked/).first()).toHaveText(
    balance,
    { useInnerText: true },
  );
  await visit(p, "Employee", "/attendance");
  await p.getByLabel("Attendance month").fill("2030-01");
  await expect(p.getByRole("row").filter({ hasText: date })).toContainText(
    "Annual",
  );
  await visit(p, "Resource Manager", "/bench?asof=" + date);
  await p.getByLabel("Search records").fill("C1001");
  await expect(
    p
      .getByText("Priya Raman", { exact: true })
      .filter({ visible: true })
      .and(p.locator("td")),
  ).toHaveCount(0);
  await visit(
    p,
    "Resource Manager",
    home("Resource Manager") + "?asof=" + date,
  );
  await p.getByLabel("Search records").fill("C1001");
  await expect(
    p.getByRole("row").filter({ hasText: "Priya Raman" }),
  ).toContainText("On leave");
});
test("07 · profile request updates the employee and directory", async ({
  page: p,
}) => {
  await visit(p, "Employee", "/profile");
  await button(p, "Request a correction").click();
  await fill(p, { City: "Kochi", Reason: "Office move" });
  await save(p, "Correction sent to HR");
  await visit(p, "HR", "/approvals");
  await p
    .locator("[data-records] > div")
    .filter({ hasText: "Office move" })
    .getByText("Approve", { exact: true })
    .click();
  await p.getByText("Decision recorded").waitFor();
  await visit(p, "HR", "/employment");
  await p.getByLabel("Search records").fill("C1001");
  await expect(
    p.getByRole("row").filter({ hasText: "Priya Raman" }),
  ).toContainText("Kochi");
  await visit(p, "Employee", "/profile");
  await expect(p.locator("main")).toContainText("Kochi, India");
});
