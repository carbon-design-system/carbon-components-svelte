// A new page for each test, which can set the network.
import { expect, type Page, test } from "statius/test";
import { parity } from "./helpers/parity";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const tile = (page: Page, name: string) =>
  page.locator("#gallery").getByRole("button", { name, exact: true });
const panel = (page: Page) => page.locator(".bx--side-panel");
const title = (page: Page) => panel(page).getByRole("heading").first();
const search = (page: Page) => page.getByRole("searchbox");
const query = (page: Page) => new URL(page.url()).search;
const steps = (page: Page) => page.evaluate(() => window.history.length);

const isInView = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const box = document.querySelector(selector)?.getBoundingClientRect();
    return !!box && box.top >= 0 && box.bottom <= window.innerHeight;
  }, selector);

test.describe("Gallery recipe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/gallery.html");
    await expect(tile(page, "Frozen pipe")).toBeVisible();
  });

  test("a search answers where a picture is used", async ({ page }) => {
    await search(page).fill("frozen");
    await expect(page.getByRole("status").first()).toHaveText("1 picture");
    await tile(page, "Frozen pipe").click();
    await expect(title(page)).toHaveText("Frozen pipe");
    await expect(panel(page).getByRole("link")).toHaveText([
      "Get ready for winter",
      "Report a fault",
      "Pipes in cold weather",
    ]);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("each picture is a step in the history, and so is Close", async ({
    page,
  }) => {
    await tile(page, "Frozen pipe").click();
    await tile(page, "Garage").click();
    await button(page, "Next picture").click();
    await expect(title(page)).toHaveText("Green power");
    await page.goBack();
    await expect(title(page)).toHaveText("Garage");
    await page.goBack();
    await expect(title(page)).toHaveText("Frozen pipe");
    await page.goForward();
    await expect(title(page)).toHaveText("Garage");

    await button(page, "Close").click();
    await expect(panel(page)).toBeHidden();
    expect(query(page)).toBe("");
    await page.goBack();
    await expect(title(page)).toHaveText("Garage");
  });

  test("typing changes the address once, in place, and keeps the panel", async ({
    page,
  }) => {
    await tile(page, "Frozen pipe").click();
    const before = await steps(page);
    await search(page).click();
    await page.keyboard.type("car");
    await expect(panel(page)).toContainText("Not in these results");
    await expect.poll(() => query(page)).toBe("?picture=frozen-pipe&q=car");
    expect(await steps(page)).toBe(before);
    await expect(search(page)).toBeFocused();
    await expect(button(page, "Next picture")).toBeDisabled();

    await panel(page)
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    await expect(panel(page)).toContainText("18 of 50");
    await expect(search(page)).toHaveValue("");
    await expect(button(page, "Next picture")).toBeFocused();
  });

  test("a pause after a space keeps the space", async ({ page }) => {
    await search(page).click();
    await page.keyboard.type("frozen ");
    await expect.poll(() => query(page)).toBe("?q=frozen");
    await page.keyboard.type("pipe");
    await expect(search(page)).toHaveValue("frozen pipe");
    await expect(tile(page, "Frozen pipe")).toBeVisible();
  });

  test("Previous and Next stop at the ends of the results", async ({
    page,
  }) => {
    await search(page).fill("car");
    await tile(page, "Electric car").click();
    await expect(panel(page)).toContainText("3 of 4");
    await button(page, "Next picture").click();
    await expect(panel(page)).toContainText("4 of 4");
    await expect(button(page, "Next picture")).toBeDisabled();
    await expect(button(page, "Previous picture")).toBeFocused();
  });

  test("the focus stays in the panel when Back turns its button off", async ({
    page,
  }) => {
    await tile(page, "Wind turbine").click();
    await tile(page, "Technician").click();
    await button(page, "Next picture").click();
    await page.goBack();
    await expect(title(page)).toHaveText("Technician");
    await expect(button(page, "Next picture")).toBeFocused();
    await page.goBack();
    await expect(title(page)).toHaveText("Wind turbine");
    await expect(button(page, "Previous picture")).toBeFocused();
  });

  test("the open tile stays in view, and gets the focus back", async ({
    page,
  }) => {
    await tile(page, "Technician").click();
    await expect(title(page)).toHaveText("Technician");
    await expect.poll(() => isInView(page, "[aria-current]")).toBe(true);
    await button(page, "Next picture").click();
    await expect(title(page)).toHaveText("Thunderstorm");
    await button(page, "Close").click();
    await expect(tile(page, "Thunderstorm")).toBeFocused();
    await expect.poll(() => isInView(page, ":focus")).toBe(true);
  });

  test("a link opens its picture outside the results, or says that it is gone", async ({
    page,
  }) => {
    await page.goto("/gallery.html?topic=bills&picture=frozen-pipe");
    await expect(title(page)).toHaveText("Frozen pipe");
    await button(page, "All topics").click();
    await expect(panel(page)).toContainText("18 of 50");

    await page.goto("/gallery.html?picture=gone");
    await expect(title(page)).toHaveText("Not found");
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("nothing found leaves a way back to all pictures", async ({ page }) => {
    await search(page).fill("zebra");
    await expect(page.getByText("No picture for “zebra”")).toBeVisible();
    await button(page, "Clear filters").click();
    await expect(page.getByRole("status").first()).toHaveText("50 pictures");
    await expect(page.getByRole("status").first()).toBeFocused();
  });

  test("a failed load can be tried again", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => "isOnline" in window,
      });
    });
    await page.goto("/gallery.html?picture=garage");
    await expect(page.getByText("The pictures weren't loaded")).toBeVisible();
    await expect(panel(page)).toBeHidden();
    await page.evaluate(() => {
      Object.assign(window, { isOnline: true });
    });
    await button(page, "Try again").click();
    await expect(title(page)).toHaveText("Garage");
  });

  test("on a phone the details take the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await tile(page, "Technician").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect((await panel(page).boundingBox())?.width).toBe(390);
    await expect(button(page, "Close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(tile(page, "Technician")).toBeFocused();
  });
});
