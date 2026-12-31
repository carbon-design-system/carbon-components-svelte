import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { nextFrames } from "./helpers/timers";

const column = (page: Page, name: string) => page.getByRole("region", { name });
const names = (page: Page, name: string) =>
  column(page, name).locator("strong").allTextContents();
const card = (page: Page, name: string) =>
  page.locator(".bx--board__item").filter({ hasText: name });
const lifted = (page: Page) => page.locator(".bx--board__lifted");

type Locator = ReturnType<typeof card>;

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box");
  return box;
}

/** Take a card by an empty part of it. */
async function lift(page: Page, name: string) {
  const { x, y } = await boxOf(card(page, name));
  await page.mouse.move(x + 150, y + 60);
  await page.mouse.down();
  await page.mouse.move(x + 156, y + 66);
  await expect(lifted(page)).toBeVisible();
}

/** `at` is how far down the element, from 0 to 1. */
async function over(page: Page, locator: Locator, at = 0.5) {
  const box = await boxOf(locator);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * at);
}

test.describe("board", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/board.html");
      await expect(column(page, "Tests")).toBeVisible();
    });

    testAxeInThemes();
  });

  for (const query of ["", "rtl"]) {
    test(`a card fills the free place it is dropped on ${query}`, async ({
      page,
    }) => {
      await page.goto(`/board.html?${query}`);
      await lift(page, "Banque du Vercors");
      const place = column(page, "Rehearsal").locator(".bx--board__place");
      const free = await boxOf(place);
      await over(page, place);
      await expect(place).toHaveClass(/bx--board__place--target/);

      await page.mouse.up();
      await expect(lifted(page)).toHaveCount(0);
      expect(await names(page, "Rehearsal")).toEqual([
        "Moselbank",
        "Banque du Vercors",
      ]);
      expect(await boxOf(card(page, "Banque du Vercors"))).toEqual(free);
      const handle = page.getByRole("button", {
        name: "Move Banque du Vercors",
      });
      await expect(handle).toBeFocused();
      // The end of a drag isn't a click on the handle.
      await expect(handle).toHaveAttribute("aria-expanded", "false");
      await expect(
        page.getByText("Banque du Vercors moved to Rehearsal, 2 of 2"),
      ).toBeAttached();
    });
  }

  test("a card lands where the line is", async ({ page }) => {
    await page.goto("/board.html");
    await lift(page, "Banque du Vercors");
    const next = card(page, "Cassa Levante");
    await over(page, next, 0.3);
    await expect(next).toHaveClass(/bx--board__item--before/);
    await page.mouse.up();
    await expect(lifted(page)).toHaveCount(0);
    expect(await names(page, "Connection")).toEqual([
      "Daugava Banka",
      "Banque du Vercors",
      "Cassa Levante",
      "Adriatik Banka",
    ]);
  });

  for (const [name, target, reason] of [
    ["Moselbank", "Tests", "Full"],
    ["Banque du Vercors", "Open", "One stage at a time"],
  ]) {
    test(`a drop on a column that refuses moves nothing: ${reason}`, async ({
      page,
    }) => {
      await page.goto("/board.html");
      const before = await page.locator("strong").allTextContents();
      await lift(page, name);
      await over(page, column(page, target), 0.7);
      await expect(lifted(page).getByText(reason)).toBeVisible();
      await page.mouse.up();
      await expect(lifted(page)).toHaveCount(0);
      expect(await page.locator("strong").allTextContents()).toEqual(before);
    });
  }

  test("Escape puts a lifted card back, and a link isn't a handle", async ({
    page,
  }) => {
    await page.goto("/board.html");
    await lift(page, "Moselbank");
    await over(page, column(page, "Open"));
    await page.keyboard.press("Escape");
    await expect(lifted(page)).toHaveCount(0);
    await page.mouse.up();
    expect(await names(page, "Rehearsal")).toEqual(["Moselbank"]);

    const link = await boxOf(card(page, "Moselbank").getByRole("link"));
    await page.mouse.move(link.x + 8, link.y + 8);
    await page.mouse.down();
    await page.mouse.move(link.x + 60, link.y + 40);
    await nextFrames(page);
    await expect(lifted(page)).toHaveCount(0);
    await page.mouse.up();
  });

  test("a narrow board scrolls inside itself, also under a drag", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/board.html");
    await expect(column(page, "Tests")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);

    await page.locator(".bx--board__scroller").evaluate((node) => {
      node.scrollLeft = 300;
    });
    await lift(page, "Moselbank");
    await page.mouse.move(776, 200);
    await expect
      .poll(() =>
        page
          .locator(".bx--board__scroller")
          .evaluate(
            (node) => node.scrollWidth - node.clientWidth - node.scrollLeft,
          ),
      )
      .toBeLessThan(2);
    await page.mouse.up();
    await expect(lifted(page)).toHaveCount(0);
    expect(await names(page, "Open")).toEqual(["Moselbank"]);
  });

  test("the focus stops below the sticky heading", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await page.goto("/board.html");
    await page.getByRole("button", { name: "Move Moselbank" }).focus();
    const hidden: string[] = [];
    const step = async (left: number): Promise<void> => {
      if (left === 0) return;
      await page.keyboard.press("Shift+Tab");
      await nextFrames(page);
      const fault = await page.evaluate(() => {
        const target = document.activeElement as HTMLElement;
        const heading = target
          .closest(".bx--board__column")
          ?.querySelector(".bx--board__header");
        if (!heading) return "outside the board";
        const top = target.getBoundingClientRect().top;
        return top < heading.getBoundingClientRect().bottom
          ? target.getAttribute("aria-label") || target.textContent
          : null;
      });
      if (fault) hidden.push(fault);
      await step(left - 1);
    };
    // The link and the handle of ten cards, and "Add a bank".
    await step(21);
    expect(hidden).toEqual([]);
  });

  for (const width of [1280, 320]) {
    test(`each row of the menu is one line in the window at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/board.html");
      await page.getByRole("button", { name: "Move Moselbank" }).click();
      const menu = page.getByRole("menu", { name: "Move Moselbank" });
      await expect(menu).toBeVisible();
      const heights = await menu
        .getByRole("menuitem")
        .evaluateAll((rows) =>
          rows.map((row) => row.getBoundingClientRect().height),
        );
      expect(heights).toEqual(Array(6).fill(32));
      const cut = await menu.evaluate((node) =>
        [...node.querySelectorAll("*")]
          .filter((part) => part.scrollWidth > part.clientWidth + 1)
          .map((part) => part.textContent?.trim())
          .filter(Boolean),
      );
      expect(cut).toEqual([]);
      // It is placed a frame after it shows.
      await expect
        .poll(async () => {
          const { x, width: size } = await boxOf(menu);
          return x >= 8 && x + size <= width - 8;
        })
        .toBe(true);
    });
  }
});

test("a finger moves a card by its handle, not by the card", async ({
  browser,
  baseURL,
  browserName,
}) => {
  test.skip(browserName === "webkit", "needs CDP");
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 1400 },
  });
  const page = await context.newPage();
  await page.goto("/board.html");
  await expect(column(page, "Tests")).toBeVisible();
  const client = await context.newCDPSession(page);
  const touch = (type: string, x: number, y: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const target = await boxOf(card(page, "Daugava Banka"));
  const from = await boxOf(card(page, "Alpenkredit"));

  await touch("touchStart", from.x + 60, from.y + 60);
  await touch("touchMove", from.x + 60, from.y + 100);
  await nextFrames(page);
  await expect(lifted(page)).toHaveCount(0);
  await touch("touchEnd", 0, 0);

  const handle = await boxOf(
    page.getByRole("button", { name: "Move Alpenkredit" }),
  );
  await touch("touchStart", handle.x + 16, handle.y + 16);
  await touch("touchMove", handle.x + 16, handle.y + 40);
  await expect(lifted(page)).toBeVisible();
  await touch("touchMove", target.x + 100, target.y + 10);
  await touch("touchEnd", 0, 0);
  await expect(lifted(page)).toHaveCount(0);
  expect((await names(page, "Connection"))[0]).toBe("Alpenkredit");
  await context.close();
});
