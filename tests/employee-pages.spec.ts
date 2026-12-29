import { test, expect } from "@playwright/test";
test("employee sidebar destinations, connected records and mobile layout", async ({
  page: p,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.clock.setFixedTime(new Date(2026, 11, 18, 13));
  await p.addInitScript(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await p.goto("/dashboard/employee");
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const nav = async (name: string) => {
    await p.locator("aside").getByRole("button", { name, exact: true }).click();
    await expect(p.locator("main")).toHaveAttribute("data-page", name);
  };
  await p.setViewportSize({ width: 1366, height: 768 });
  for (const name of [
    "My Projects",
    "My Tasks",
    "Action Items",
    "Attendance",
    "Timesheets",
    "Leaves & WFH",
    "Recognition",
    "Resource Ratings",
    "Work & Capacity",
    "MRR & Allocation",
    "Talk to CARVE",
    "Settings",
  ]) {
    await nav(name);
    await expect(p.locator("main h1")).toHaveText(name === "Attendance" ? "Attendance report" : name);
    for (const width of [1366, 390, 320]) {
      await p.setViewportSize({ width, height: width === 1366 ? 768 : 844 });
      await p.emulateMedia({ colorScheme: width === 390 ? "dark" : "light" });
      await p.waitForTimeout(290);
      const dimensions = await p.evaluate(() => {
        const m = document.querySelector("main")!;
        return [
          document.documentElement.scrollWidth - innerWidth,
          m.scrollWidth - m.clientWidth,
          m.scrollHeight - m.clientHeight,
        ];
      });
      console.log(name, width, dimensions);
      expect.soft(dimensions.slice(0, 2), name).toEqual([0, 0]);
      if (width !== 320)
        await p.screenshot({
          path:
            "screens/employee-" +
            name.toLowerCase().replaceAll(" ", "-").replaceAll("&", "and") +
            width +
            ".png",
          fullPage: true,
        });
    }
    await p.setViewportSize({ width: 1366, height: 768 });
  }
  await nav("My Tasks");
  await p.getByRole("button", { name: /Login API/ }).click();
  await button("Complete task").click();
  await nav("Action Items");
  await expect(
    p
      .locator(".action-row")
      .filter({ hasText: "Review login changes" })
      .getByText("Completed"),
  ).toBeVisible();
  await nav("Timesheets");
  await button("Log time").click();
  await button("Add entry").click();
  await button("Save timesheet").click();
  await expect(
    p.locator("main").getByText("39h", { exact: true }),
  ).toBeVisible();
  await nav("Work & Capacity");
  await expect(
    p.locator("main").getByText("153h", { exact: true }).first(),
  ).toBeVisible();
  await p.reload();
  await expect(p.locator("main h1")).toHaveText("Work & Capacity");
  await nav("My Projects");
  await button("View performance").click();
  await expect(p.locator(".through [data-lit=true]")).toContainText("10 / 12");
  expect(errors).toEqual([]);
});
