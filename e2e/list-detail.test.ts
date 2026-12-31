import { expect, type Page, test } from "statius";
import { parity } from "./helpers/parity";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const item = (page: Page, index: number) =>
  page.locator("[data-list-detail-id]").nth(index);
const heading = (page: Page) => page.getByRole("heading", { level: 2 });
const detail = (page: Page) => page.locator(".bx--list-detail__detail");
const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { events: string[] }).events);
const inView = (page: Page, index: number) =>
  item(page, index).evaluate((node) => {
    const { top, bottom } = node.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight;
  });

test.describe("ListDetail", () => {
  for (const width of [1100, 390]) {
    test(`has no accessibility violations at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/list-detail.html?request=REQ-48189");
      await expect(detail(page)).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("opens beside the list, steps and closes", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/list-detail.html");
    await expect(detail(page)).toHaveCount(0);

    await item(page, 20).click();
    await expect(heading(page)).toBeFocused();
    await expect(heading(page)).toBeInViewport();
    await expect(page.getByText("21 of 24")).toBeVisible();
    expect(await inView(page, 20)).toBe(true);

    // The end of the list keeps the focus on the button.
    await button(page, "Next").focus();
    for (const position of ["22", "23", "24", "24"]) {
      await page.keyboard.press("Enter");
      await expect(page.getByText(`${position} of 24`)).toBeVisible();
    }
    await expect(button(page, "Next")).toBeFocused();
    expect(await inView(page, 23)).toBe(true);

    await button(page, "Close").click();
    await expect(detail(page)).toHaveCount(0);
    await expect(item(page, 23)).toBeFocused();
    await expect.poll(() => page.evaluate(() => location.search)).toBe("");
    expect(await inView(page, 23)).toBe(true);
    expect(await events(page)).toEqual([
      "open REQ-48153 item",
      "open REQ-48150 next",
      "open REQ-48147 next",
      "open REQ-48144 next",
      "close REQ-48144 close-button",
    ]);
  });

  test("takes the place of a narrow list", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/list-detail.html");
    await item(page, 20).click();
    await expect(page.locator(".bx--list-detail__list")).toBeHidden();
    await expect(heading(page)).toBeFocused();
    await expect(heading(page)).toBeInViewport();
    await expect(button(page, "Close")).toBeHidden();

    await button(page, "Back to Requests").click();
    await expect(item(page, 20)).toBeFocused();
    await page.waitForTimeout(100);
    expect(await inView(page, 20)).toBe(true);

    // The browser's Back does the same, without an event.
    await item(page, 20).click();
    await expect(heading(page)).toBeFocused();
    await page.evaluate(() => history.back());
    await expect(item(page, 20)).toBeFocused();
    expect((await events(page)).length).toBe(3);
  });

  test("Back after Next shows the item that was open last", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/list-detail.html?count=60");
    await item(page, 22).click();
    await expect(heading(page)).toBeFocused();
    await button(page, "Next").focus();
    for (let step = 0; step < 20; step += 1) await page.keyboard.press("Enter");
    await expect(page.getByText("43 of 60")).toBeVisible();

    await page.evaluate(() => history.back());
    await expect(item(page, 42)).toBeFocused();
    await page.waitForTimeout(100);
    expect(await inView(page, 42)).toBe(true);
  });

  test("Escape closes, but not from a field or an open menu", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/list-detail.html");
    await item(page, 0).focus();
    await page.keyboard.press("Enter");
    await expect(heading(page)).toBeFocused();

    await page.getByRole("textbox", { name: "Answer" }).focus();
    await page.keyboard.press("Escape");
    await page.getByRole("combobox").click();
    await page.keyboard.press("Escape");
    await page.locator(".bx--overflow-menu").click();
    await expect(page.getByRole("menuitem")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menuitem")).toHaveCount(0);
    await expect(detail(page)).toBeVisible();

    await button(page, "Send").focus();
    await page.keyboard.press("Escape");
    await expect(item(page, 0)).toBeFocused();
  });

  test("a click never leaves the page, a modified one is the browser's", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/list-detail.html?controls");
    await item(page, 1).click();
    await item(page, 1).click();
    await expect(heading(page)).toBeFocused();
    expect(await events(page)).toEqual(["open REQ-48210 item"]);

    const prevented = await item(page, 2).evaluate((node) => {
      const results: boolean[] = [];
      document.addEventListener("click", (event) => {
        results.push(event.defaultPrevented);
        event.preventDefault();
      });
      for (const init of [
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true },
        { altKey: true },
        {},
      ]) {
        node.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, ...init }),
        );
      }
      return results;
    });
    expect(prevented).toEqual([false, false, false, false, true]);

    await button(page, "Prevent").click();
    await item(page, 5).click();
    await button(page, "Close").click();
    await expect(heading(page)).toHaveText("Slow network in building 4");
    expect(await page.evaluate(() => location.search)).toContain("REQ-48207");
  });

  test("an item stays open when the list no longer has it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/list-detail.html?controls");
    await item(page, 8).click();
    await button(page, "Open only").click();
    await expect(page.getByText("Not in this list")).toBeVisible();
    for (const name of ["Previous", "Next"]) {
      await expect(button(page, name)).toHaveAttribute("aria-disabled", "true");
    }
    await button(page, "Close").click();
    await expect(page.locator(".bx--list-detail__list")).toBeFocused();
  });

  test("fill shows an item far down that the address opens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 300 });
    await page.goto("/list-detail.html?fill&count=60&request=REQ-48081");
    await expect(page.getByText("45 of 60")).toBeVisible();
    const shows = () =>
      page.evaluate(() => {
        const list = document.querySelector(".bx--list-detail__list");
        const current = list?.querySelector('[aria-current="true"]');
        if (!list || !current) return false;
        const box = list.getBoundingClientRect();
        const { top, bottom } = current.getBoundingClientRect();
        return top >= box.top - 1 && bottom <= box.bottom + 1;
      });
    await expect.poll(shows).toBe(true);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test("fill scrolls each side in the height of the parent", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/list-detail.html?fill&request=REQ-48207");
    const heights = await page.evaluate(() =>
      [".bx--list-detail", ".bx--list-detail__list", ".bx--list-detail__detail"]
        .map((selector) => document.querySelector(selector))
        .map((node) => node?.getBoundingClientRect().height),
    );
    expect(heights).toEqual([480, 480, 480]);
    for (let step = 0; step < 15; step += 1) {
      await button(page, "Next").click();
    }
    await expect(page.getByText("18 of 24")).toBeVisible();
    const box = await item(page, 17).boundingBox();
    const main = await page.locator("main").boundingBox();
    expect(box && main && box.y + box.height <= main.y + main.height).toBe(
      true,
    );
  });
});
