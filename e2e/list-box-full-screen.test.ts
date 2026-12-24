import type { Browser, Page } from "statius";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

async function phonePage(browser: Browser, baseURL?: string) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 700 },
    baseURL,
  });
  return { context, page: await context.newPage() };
}

const sheetBox = (page: Page) =>
  page.evaluate(() => {
    const box = document
      .querySelector(".bx--list-box__wrapper--sheet")
      ?.getBoundingClientRect();
    return box && [box.left, box.top, box.width, box.height];
  });

const inField = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("role"));

test.describe("a list box over the whole screen of a phone", () => {
  test("ComboBox fills the screen, and a press on an option returns to the field", async ({
    browser,
  }, info) => {
    const { context, page } = await phonePage(
      browser,
      info.project.use.baseURL,
    );
    await page.goto("/list-box-full-screen.html");
    const field = page.getByRole("combobox", { name: "Server", exact: true });
    await field.tap();

    const sheet = page.getByRole("dialog", { name: "Server" });
    await expect(sheet).toBeFocused();
    expect(await sheetBox(page)).toEqual([0, 0, 390, 700]);
    await expect(field).toHaveValue("");
    await parity(page).toHold("axe", { include: "#app" });

    await sheet.locator("label").tap();
    await expect(field).toBeFocused();
    await page.keyboard.type("fra");
    await sheet.locator(".bx--list-box__sheet-search").tap({ force: true });
    await expect(page.getByRole("option")).toHaveCount(6);

    await page.getByRole("option", { name: "auth-prod-fra-0002" }).tap();
    await expect(sheet).toHaveCount(0);
    await expect(field).toHaveValue("auth-prod-fra-0002");
    await expect(field).toBeFocused();
    // The on-screen keyboard stays away.
    await expect(field).toHaveAttribute("inputmode", "none");
    await context.close();
  });

  test("MultiSelect keeps the keyboard away between options, and Done closes", async ({
    browser,
  }, info) => {
    const { context, page } = await phonePage(
      browser,
      info.project.use.baseURL,
    );
    await page.goto("/list-box-full-screen.html");
    const field = page.getByRole("combobox", { name: "Servers" });
    await field.tap();
    await expect(page.getByRole("dialog", { name: "Servers" })).toBeFocused();
    const summary = page.locator(".bx--list-box__menu-summary");
    await expect(summary).toContainText("3 selected");

    await page.getByRole("option", { name: "auth-prod-dal-0003" }).tap();
    await expect(summary).toContainText("4 selected");
    expect(await inField(page)).not.toBe("combobox");

    await summary.getByText("Clear").tap();
    await expect(summary).toContainText("0 selected");
    expect(await inField(page)).not.toBe("combobox");
    await page.getByRole("option", { name: "auth-prod-dal-0003" }).tap();
    await parity(page).toHold("axe", { include: "#app" });

    await summary.getByText("Done").tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(field).toBeFocused();
    await context.close();
  });

  test("Tab stays inside, and Escape closes only the list in a modal", async ({
    browser,
  }, info) => {
    const { context, page } = await phonePage(
      browser,
      info.project.use.baseURL,
    );
    await page.goto("/list-box-full-screen.html?modal");
    await page.getByRole("combobox", { name: "Server" }).tap();
    const sheet = page.locator(".bx--list-box__wrapper--sheet");
    await expect(sheet).toBeFocused();
    expect(await sheetBox(page)).toEqual([0, 0, 390, 700]);

    for (let press = 0; press < 4; press += 1) {
      // eslint-disable-next-line no-await-in-loop -- one press at a time
      await page.keyboard.press("Tab");
      expect(
        // eslint-disable-next-line no-await-in-loop -- one press at a time
        await sheet.evaluate((node) => node.contains(document.activeElement)),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(
      page.getByRole("dialog", { name: "Move servers" }),
    ).toBeVisible();
    await context.close();
  });

  test("without CloseWatcher, the back button closes the list and stays on the page", async ({
    browser,
  }, info) => {
    const { context, page } = await phonePage(
      browser,
      info.project.use.baseURL,
    );
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, "CloseWatcher");
    });
    await page.goto("/list-box-full-screen.html");
    const entries = () => page.evaluate(() => history.length);
    const before = await entries();
    await page.getByRole("combobox", { name: "Server", exact: true }).tap();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await entries()).toBe(before + 1);

    await page.evaluate(() => history.back());
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Move servers" }),
    ).toBeVisible();
    await context.close();
  });

  test("a narrow window with a mouse keeps the menu below the field", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/list-box-full-screen.html");
    await page.getByRole("combobox", { name: "Server", exact: true }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
