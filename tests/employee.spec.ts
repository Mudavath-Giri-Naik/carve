import { test, expect, Page } from "@playwright/test";

async function sign(page: Page) {
  await page.goto("/login");
  await page
    .getByRole("button", { name: "Sign in with Microsoft 365" })
    .click();
  await expect(page.getByText("Today’s priorities")).toBeVisible({
    timeout: 30000,
  });
}
async function user(page: Page, name: string) {
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByText("Switch demo user").click();
  await page.getByRole("option").filter({ hasText: name }).first().click();
}
test("storage denied still allows sign-in, updates, navigation and user switching", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of [
      "indexedDB",
      "sessionStorage",
      "localStorage",
      "BroadcastChannel",
    ]) {
      Object.defineProperty(window, key, {
        configurable: true,
        get() {
          throw new DOMException("Denied by browser", "SecurityError");
        },
      });
    }
  });
  await sign(page);
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  const checkout = page.getByRole("button", { name: "Check out", exact: true });
  await expect(checkout).toBeVisible();
  await page.getByText("Attendance report", { exact: true }).click();
  await page.getByText("Back to dashboard").click();
  await expect(checkout).toBeVisible();
  await user(page, "Ananya Rao");
  await expect(page.getByText("HR Dashboard")).toBeVisible({ timeout: 20000 });
  await user(page, "Priya Raman");
  await checkout.click();
  await expect(page.getByText("Day complete")).toBeVisible();
  await expect(page.getByText(/storage unavailable/i)).toHaveCount(0);
});
test("blocked IndexedDB writes keep a usable tab snapshot", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      if (args[1] === "readwrite")
        throw new DOMException("No space", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await sign(page);
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Check out", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Check out", exact: true }).click();
  await expect(page.getByText("Day complete")).toBeVisible();
});
test("responsive attendance and both themes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/login");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: "screens/login-dark.png" });
  await sign(page);
  for (const theme of ["dark", "light"]) {
    if (theme === "light")
      await page.getByRole("button", { name: "Theme", exact: true }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        ),
      )
      .toBe(theme === "dark");
    if (theme === "light") {
      // Sonner pauses dismissal while the pointer rests on a notification.
      await page.mouse.move(5, 320);
      await page.getByText("Changes saved").waitFor({ state: "hidden" });
    }
    for (const [width, height] of [
      [1366, 800],
      [1920, 1080],
      [1024, 768],
      [768, 1024],
      [844, 390],
      [390, 844],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: "screens/employee-" + theme + "-" + width + ".png",
        fullPage: true,
      });
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      await expect(
        page.getByRole("button", { name: "Check in", exact: true }),
      ).toBeInViewport();
    }
  }
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await expect(page.getByRole("timer")).not.toHaveText("00:00:00");
  await page.reload();
  await page.getByRole("button", { name: "Check out", exact: true }).click();
  await expect(page.getByText("Day complete")).toBeVisible();
  expect(errors).toEqual([]);
});
test("incompatible saved data falls back to the bundled directory", async ({
  page,
}) => {
  await page.goto("/login");
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const db = indexedDB.open("keyval-store");
      db.onupgradeneeded = () => db.result.createObjectStore("keyval");
      db.onsuccess = () => {
        const transaction = db.result.transaction("keyval", "readwrite");
        transaction
          .objectStore("keyval")
          .put({ people: [], rev: 5 }, "carve.v1");
        transaction.oncomplete = () => {
          db.result.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
      db.onerror = () => reject(db.error);
    });
  });
  await sign(page);
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Check out", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Check out", exact: true }),
  ).toBeVisible();
});
