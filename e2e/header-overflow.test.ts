import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const more = (page: Page) =>
  page.getByRole("button", { name: "More", exact: true });
const item = (page: Page, name: string) =>
  page.getByRole("menuitem", { name, exact: true });

/** The header controls that show, and those that run past the window. */
function controls(page: Page) {
  return page.getByRole("banner").evaluate((header) => {
    const shown = Array.from(
      header.querySelectorAll<HTMLElement>("button, a"),
    ).filter((el) => el.offsetWidth > 0);
    const isOutside = (el: HTMLElement) => {
      const { left, right } = el.getBoundingClientRect();
      return left < -1 || right > document.documentElement.clientWidth + 1;
    };
    return {
      count: shown.length,
      outside: shown.filter(isOutside).map((el) => el.outerHTML.slice(0, 200)),
    };
  });
}

async function setTextSize(page: Page, size: string) {
  await page.evaluate((value) => {
    document.documentElement.style.fontSize = value;
  }, size);
}

test.describe("Header with more than fits", () => {
  for (const { page: header, width, text = "", dir = "ltr" } of [
    { page: "narrow", width: 390 },
    { page: "narrow", width: 320, dir: "rtl" },
    { page: "narrow", width: 320, text: "200%" },
    { page: "full", width: 320 },
    { page: "full", width: 1056 },
    { page: "full", width: 1440, text: "200%" },
  ]) {
    test(`keeps every control in the window: ${header} ${width}px ${text} ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      if (header === "full") await page.goto("/header-full.html?nav");
      else await page.goto("/header-narrow.html");
      await setTextSize(page, text);
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);

      await expect(more(page)).toBeVisible();
      await expect.poll(async () => (await controls(page)).outside).toEqual([]);
      if (width === 1056) return;
      const menuButton = page.getByRole("button", { name: "Open menu" });
      expect((await menuButton.boundingBox())?.width).toBe(text ? 96 : 48);
    });
  }

  test("runs an action from the menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/header-full.html");

    await more(page).click();
    await parity(page).toHold("axe", { include: ".bx--menu" });
    await item(page, "Settings").click();
    await expect(page.getByText("Last action: Settings")).toBeVisible();
    await expect(more(page)).toBeFocused();
  });

  test("keeps the shortcut of an action in the menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/header-full.html");
    await expect(more(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Settings" })).toBeHidden();

    await page.keyboard.press("s");
    await expect(page.getByText("Last action: Settings")).toBeVisible();
  });

  test("opens a panel from the menu, and Escape returns to the button", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/header-full.html");

    await more(page).click();
    await item(page, "Help").click();
    await expect(page.getByRole("link", { name: "Guides" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "Guides" })).toHaveCount(0);
    await expect(more(page)).toBeFocused();
  });

  test("opens the search from the menu when it doesn't fit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/header-full.html?nav");
    await expect(page.getByRole("search")).toBeHidden();

    await more(page).click();
    await item(page, "Search").click();
    await expect(page.getByRole("textbox")).toBeFocused();
    expect((await page.getByRole("search").boundingBox())?.width).toBe(320);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("search")).toBeHidden();
    await expect(more(page)).toBeFocused();
  });

  test("shows the badge of an action in the menu", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/header-narrow.html?badge");
    const badged = page.getByRole("button", {
      name: "More: Settings, Notifications 4",
      exact: true,
    });
    await expect(badged).toBeVisible();
    const dot = page.locator(
      ".bx--btn__badge-wrapper:has([aria-haspopup=menu]) > .bx--badge-indicator",
    );
    await expect(dot).toBeVisible();
    await expect(dot).toHaveText("");
    await parity(page).toHold("axe", { include: ".bx--header" });

    await badged.click();
    await parity(page).toHold("axe", { include: ".bx--menu" });
    const row = item(page, "Notifications 4");
    const [rowBox, countBox] = await Promise.all([
      row.boundingBox(),
      row.locator(".bx--badge-indicator").boundingBox(),
    ]);
    expect((countBox?.x ?? 0) + (countBox?.width ?? 0)).toBeCloseTo(
      (rowBox?.x ?? 0) + (rowBox?.width ?? 0) - 16,
      0,
    );

    await row.click();
    await expect(more(page)).toBeVisible();
    await expect(dot).toHaveCount(0);
  });

  test("brings the actions back in a wider window", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/header-full.html");
    await expect(more(page)).toBeVisible();
    const { count } = await controls(page);

    await page.setViewportSize({ width: 800, height: 640 });
    await expect(more(page)).toHaveCount(0);
    // Six more show in place of "More", and "Release notes" is a link.
    expect((await controls(page)).count).toBeGreaterThan(count);
    await expect(
      page.getByRole("link", { name: "Release notes" }),
    ).toBeVisible();
  });

  test("the shortcut hint of the search goes before an action", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1240, height: 640 });
    await page.goto("/header-full.html?nav&shortcut");
    const hint = page.locator(".bx--header__search-shortcut");
    await expect(hint).toHaveCount(0);
    await expect(more(page)).toHaveCount(0);
    expect((await controls(page)).outside).toEqual([]);

    await page.setViewportSize({ width: 1440, height: 640 });
    await expect(hint).toBeVisible();
  });

  test("moves the links into the side nav when they don't fit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 640 });
    await page.goto("/header-full.html?nav");
    const headerLinks = page.getByRole("banner").getByText("Catalog");
    await expect(headerLinks).toBeVisible();

    await setTextSize(page, "200%");
    await expect(headerLinks).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(
      page.getByRole("navigation").getByText("Catalog").last(),
    ).toBeVisible();

    await setTextSize(page, "100%");
    await expect(headerLinks).toBeVisible();
    await expect(page.getByRole("button", { name: /menu$/ })).toHaveCount(0);
  });
});
