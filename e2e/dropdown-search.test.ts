import type { Page } from "statius";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const search = (page: Page) => page.getByRole("combobox", { name: /^Find a/ });

/** The top of the search and of the options, and the options' scroll. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const field = document.querySelector(".bx--list-box__search");
    const options = document.querySelector(".bx--list-box__menu-options");
    if (!(field && options)) return null;
    return {
      search: Math.round(field.getBoundingClientRect().top),
      options: Math.round(options.getBoundingClientRect().top),
      scrollTop: options.scrollTop,
    };
  });

test.describe("Dropdown search", () => {
  test("has no accessibility violations, open and with nothing found", async ({
    page,
  }) => {
    await page.goto("/dropdown-search.html");
    await page.getByRole("combobox", { name: "Supplier" }).click();
    await expect(search(page)).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.type("dalian");
    await expect(page.getByText("No results")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("Tab goes on to the next field", async ({ page }) => {
    await page.goto("/dropdown-search.html");
    await page.getByRole("combobox", { name: "Supplier" }).click();
    await expect(search(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("textbox", { name: "Part number" }),
    ).toBeFocused();
  });

  test("the search stays in place while 400 options scroll", async ({
    page,
  }) => {
    await page.goto("/dropdown-search.html?variant=bolts");
    const field = page.getByRole("combobox", { name: "Bolt", exact: true });
    await field.click();
    await expect(search(page)).toBeFocused();
    const before = await layout(page);

    // Up from the first one to the last.
    await page.keyboard.press("PageUp");
    await page.keyboard.press("PageUp");
    await page.keyboard.press("PageUp");
    await page.keyboard.press("ArrowUp");
    const last = page.getByRole("option", { name: "Bolt M20 × 265" });
    await expect(last).toBeInViewport();
    const after = await layout(page);
    expect(after?.search).toBe(before?.search);
    expect(after?.scrollTop).toBeGreaterThan(1000);

    await page.keyboard.press("Enter");
    await expect(field).toContainText("Bolt M20 × 265");
    await expect(field).toBeFocused();
  });

  test("another search starts at the top of the options", async ({ page }) => {
    await page.goto("/dropdown-search.html?variant=bolts");
    await page.getByRole("combobox", { name: "Bolt", exact: true }).click();
    await expect(search(page)).toBeFocused();
    await page.keyboard.type("b");
    const options = page.locator(".bx--list-box__menu-options");
    await options.evaluate((el) => {
      el.scrollTop = 4000;
    });
    await expect(
      page.getByRole("option", { name: "Bolt M6 × 20", exact: true }),
    ).toHaveCount(0);

    await page.keyboard.type("o");
    await expect
      .poll(async () => (await layout(page))?.scrollTop)
      .toBeLessThan(50);
    await expect(
      page.getByRole("option", { name: "Bolt M6 × 20", exact: true }),
    ).toBeInViewport();
  });

  test("keeps the search focused where the page cuts off the menu", async ({
    page,
  }) => {
    await page.goto("/dropdown-search.html?variant=clipped");
    const field = page.getByRole("combobox", { name: "Supplier" });
    await field.focus();
    await page.keyboard.type("brem");
    await expect(search(page)).toBeFocused();
    await expect(search(page)).toHaveValue("brem");
    await expect(page.getByRole("option")).toHaveCount(2);

    await page.keyboard.press("Escape");
    await expect(field).toBeFocused();
    await field.click();
    await expect(page.getByRole("option")).toHaveCount(8);
    await expect(search(page)).toBeFocused();
  });

  test("a menu above its field has the search next to the field", async ({
    page,
  }) => {
    await page.goto("/dropdown-search.html?variant=up");
    await page.getByRole("combobox", { name: "Supplier" }).click();
    await expect(search(page)).toBeFocused();
    await expect
      .poll(async () => {
        const box = await layout(page);
        return box && box.search > box.options;
      })
      .toBe(true);
  });

  test("in a modal, Escape closes only the menu", async ({ page }) => {
    await page.goto("/dropdown-search.html?variant=modal");
    const field = page.getByRole("combobox", { name: "Supplier" });
    await field.click();
    await expect(search(page)).toBeFocused();
    await page.keyboard.type("brem");
    await expect(page.getByRole("option")).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(search(page)).toHaveCount(0);
    await expect(field).toBeFocused();
    await expect(
      page.getByRole("dialog", { name: "Order a part" }),
    ).toBeVisible();
  });

  test("on a phone, the search waits for a press and the focus returns", async ({
    browser,
  }, info) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 700 },
      baseURL: info.project.use.baseURL,
    });
    const page = await context.newPage();
    await page.goto("/dropdown-search.html?full");
    const field = page.locator(".bx--list-box__field");
    await field.tap();

    const sheet = page.locator(".bx--list-box__wrapper--sheet");
    await expect(sheet).toBeFocused();
    await expect(field).toBeHidden();
    await parity(page).toHold("axe", { include: "#app" });

    await search(page).tap();
    await expect(search(page)).toBeFocused();
    await page.keyboard.type("hansa");
    await page.getByRole("option", { name: /Hansa/ }).tap();
    await expect(sheet).toHaveCount(0);
    await expect(field).toContainText("Hansa Rohrbau");
    await expect(field).toBeFocused();

    await field.tap();
    await page.getByRole("button", { name: "Close" }).tap();
    await expect(sheet).toHaveCount(0);
    await expect(field).toBeFocused();
    await context.close();
  });
});
