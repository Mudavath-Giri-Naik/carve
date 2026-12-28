import { test, expect } from "@playwright/test";
import { home, roles } from "../domain/model";
test("all demo previews, sidebar destinations, small screens and desktop shell", async ({
  page,
}) => {
  test.setTimeout(900000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "carve.v1",
      JSON.stringify({ id: "C1001", role: "Employee" }),
    ),
  );
  await page.goto("/dashboard/employee");
  if (process.env.NAV_ROLE) expect(roles).toContain(process.env.NAV_ROLE);
  for (const role of roles) {
    if (process.env.NAV_ROLE && role !== process.env.NAV_ROLE) continue;
    await page.setViewportSize({ width: 1366, height: 768 });
    if (role !== "Employee") {
      await page.getByLabel("Switch workspace user", { exact: true }).click();
      await page.getByRole("combobox", { name: "Preview role" }).click();
      await page.locator('[role=option][data-key="' + role + '"]').click();
    }
    const main = page.locator("main");
    await expect(main).toHaveAttribute("data-role", role, { timeout: 20000 });
    await expect(main).toHaveAttribute("data-view", home(role));
    const urls = await page
      .locator("aside nav a[href]:not([href*='?'])")
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute("href")!));
    expect(urls).toContain(home(role));
    console.log(role, urls.length);
    for (const url of urls) {
      if (url !== home(role)) {
        await page.locator('aside nav a[href="' + url + '"]').click();
        await expect(main).toHaveAttribute("data-view", url, {
          timeout: 15000,
        });
      }
      await expect(main).not.toContainText("Access unavailable");
      for (const [width, height] of url === home(role)
        ? [
            [1920, 1080],
            [1280, 720],
            [1024, 640],
            [768, 1024],
            [390, 844],
            [320, 568],
          ]
        : [
            [1366, 768],
            [390, 844],
          ]) {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({
          colorScheme: width < 960 ? "dark" : "light",
        });
        await page.waitForTimeout(100);
        const result = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
        }));
        if (result.width > width) {
          console.log(
            await page.evaluate(() =>
              Array.from(document.querySelectorAll("body *"))
                .filter(
                  (el) => el.getBoundingClientRect().right > innerWidth + 1,
                )
                .slice(0, 8)
                .map((el) => [
                  el.tagName,
                  el.getAttribute("class"),
                  el.clientWidth,
                ]),
            ),
          );
        }
        expect
          .soft(result.width, role + " " + url + " " + width)
          .toBeLessThanOrEqual(width);
        if (width >= 960)
          expect
            .soft(result.height, role + " " + url + " " + height)
            .toBeLessThanOrEqual(height);
        if (url === home(role) && (width === 390 || width === 1280))
          await page.screenshot({
            path:
              "screens/preview-" + url.split("/").pop() + "-" + width + ".png",
          });
      }
      await page.setViewportSize({ width: 1366, height: 768 });
    }
  }
  expect(errors).toEqual([]);
});
