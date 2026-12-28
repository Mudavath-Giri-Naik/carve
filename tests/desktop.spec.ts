import { test, expect } from "@playwright/test";
const workflows = [
  [
    "Employee",
    "dashboard/employee",
    "my-zone",
    "my-zone?tab=Overview",
    "my-zone?tab=Resource Rating",
    "my-zone?tab=MRR Credit Allocation",
    "my-zone?tab=Action Items",
    "my-zone?tab=Leaves",
    "my-zone?date=2026-12-26",
    "projects",
    "projects?tab=Task board",
    "projects?tab=Performance",
    "projects?tab=Bugs",
    "profile",
    "profile?tab=org",
    "settings",
    "reports",
    "assistant",
  ],
  ["Team Lead", "dashboard/team-lead", "teams", "projects?tab=Task board"],
  ["Manager", "dashboard/manager", "clients", "teams", "approvals"],
  [
    "HR",
    "dashboard/hr",
    "people",
    "people?tab=Assets",
    "people?tab=Holidays",
    "people?tab=Balances",
    "people?tab=Hierarchy",
    "approvals",
    "reports",
    "reports?tab=KPI",
  ],
  ["CEO", "dashboard/ceo", "clients"],
  [
    "Admin",
    "dashboard/admin",
    "admin",
    "admin?tab=Teams",
    "admin?tab=Projects",
    "admin?tab=Departments",
    "admin?tab=Team types",
    "admin?tab=Clients",
    "admin?tab=Allocations",
    "admin?tab=Audit",
  ],
];
test("desktop workspace fits without page or table scrolling", async ({
  page,
}) => {
  test.setTimeout(600000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [i, [role, ...urls]] of workflows.entries()) {
    await page.evaluate(
      (s) => sessionStorage.setItem("carve.v1", JSON.stringify(s)),
      { id: "C" + (1001 + i), role },
    );
    for (const url of urls) {
      if (process.env.FIT_ONLY && !new RegExp(process.env.FIT_ONLY).test(url))
        continue;
      await page.goto("/" + url);
      await page.locator("main[data-view]").waitFor({ timeout: 10000 });
      await expect(page.getByText("Access unavailable")).toHaveCount(0);
      for (const [width, height] of [
        [1366, 768],
        [1280, 720],
        [1024, 640],
        [1536, 864],
        [1920, 1080],
        [1280, 800],
        [1440, 900],
        [1100, 700],
        [1280, 650],
      ]) {
        await page.setViewportSize({ width, height });
        // Wait for the sidebar and responsive table pagination to settle after resizing.
        await page.waitForTimeout(320);
        const result = await page.evaluate(() => {
          const root = document.documentElement;
          const main = document.querySelector("main")!;
          const overflow = [...document.querySelectorAll("main *,aside>div")]
            .filter(
              (el) =>
                el.clientWidth &&
                el.clientHeight &&
                (el.scrollWidth > el.clientWidth + 3 ||
                  el.scrollHeight > el.clientHeight + 3) &&
                ["scroll", "auto"].includes(getComputedStyle(el).overflowX),
            )
            .map((el) => el.getAttribute("data-slot") || el.tagName);
          return {
            h: root.scrollHeight - innerHeight,
            w: root.scrollWidth - innerWidth,
            overflow,
            rows: [...main.children].map((el) =>
              Math.round(el.getBoundingClientRect().height),
            ),
          };
        });
        if (result.h || result.w || result.overflow.length)
          console.log(role, url, width, JSON.stringify(result));
        expect
          .soft(
            [result.h, result.w, ...result.overflow],
            role + " " + url + " " + width,
          )
          .toEqual([0, 0]);
        if (
          url.startsWith("dashboard/") ||
          ["my-zone", "settings", "people"].includes(url)
        ) {
          if ([1366, 1280, 1024].includes(width))
            await page.screenshot({
              path:
                "screens/fit-" + url.split("/").pop() + "-" + width + ".png",
              fullPage: true,
            });
        }
      }
    }
  }
});
