import type { Browser, Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const tab = (page: Page, id: string) => page.locator(`#${id}`);
const line = (page: Page) => page.locator(".bx--tabs-reorder__line");
const label = (page: Page) => page.locator(".bx--tabs-reorder__label");
const order = (page: Page) =>
  page.getByRole("tab").evaluateAll((tabs) => tabs.map((node) => node.id));

async function boxOf(locator: ReturnType<typeof line>) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box");
  return box;
}

/** The part that drags loads after the tabs show. */
async function ready(page: Page, id = "pool") {
  await expect(async () => {
    await tab(page, id).click({ button: "right" });
    await expect(page.getByRole("menu")).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
}

async function lift(page: Page, id: string) {
  const box = await boxOf(tab(page, id));
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 5, y);
  await expect(label(page)).toBeVisible();
}

/** `at` is how far along the tab, from 0 to 1, from the left. */
async function over(page: Page, id: string, at: number) {
  const box = await boxOf(page.locator(`li:has(> #${id})`));
  await page.mouse.move(box.x + box.width * at, box.y + box.height / 2);
}

test.describe("Tabs that move", () => {
  for (const query of ["", "type=default&fixed", "rtl"]) {
    test(`a dragged tab lands where the line is (${query})`, async ({
      page,
    }) => {
      await page.goto(`/tabs-reorder.html?${query}`);
      await ready(page);
      const [near, far] = query === "rtl" ? [0.8, 0.2] : [0.2, 0.8];
      await lift(page, "commit");
      await expect(label(page)).toHaveText("commit.go");
      // Next to itself, nothing would change.
      await over(page, "main", far);
      await expect(line(page)).toHaveCount(0);

      await over(page, "consumer", near);
      const target = await boxOf(page.locator("li:has(> #consumer)"));
      const drawn = await boxOf(line(page));
      const edge = query === "rtl" ? target.x + target.width : target.x;
      expect(Math.abs(drawn.x + 1 - edge)).toBeLessThan(2);

      await page.mouse.up();
      await expect(line(page)).toHaveCount(0);
      await expect
        .poll(() => order(page))
        .toEqual([
          "pgpool",
          "schema",
          "pool",
          "commit",
          "consumer",
          "batch",
          "main",
        ]);
      // A drag isn't a click.
      await expect(tab(page, "pool")).toHaveAttribute("aria-selected", "true");
    });
  }

  test("a tab doesn't go past the pinned ones", async ({ page }) => {
    await page.goto("/tabs-reorder.html");
    await ready(page);
    await lift(page, "commit");
    await over(page, "pgpool", 0.1);
    const target = await boxOf(page.locator("li:has(> #pool)"));
    const drawn = await boxOf(line(page));
    expect(Math.abs(drawn.x + 1 - target.x)).toBeLessThan(2);
    await page.mouse.up();
    await expect
      .poll(() => order(page))
      .toEqual([
        "pgpool",
        "schema",
        "commit",
        "pool",
        "consumer",
        "batch",
        "main",
      ]);
  });

  test("Escape cancels, and letting go doesn't select", async ({ page }) => {
    await page.goto("/tabs-reorder.html");
    await ready(page);
    await lift(page, "commit");
    await page.keyboard.press("Escape");
    await expect(label(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(tab(page, "pool")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Moves: 0")).toBeVisible();

    await tab(page, "commit").click();
    await expect(tab(page, "commit")).toHaveAttribute("aria-selected", "true");
  });

  test("a drag leaves the focus where it was", async ({ page }) => {
    await page.goto("/tabs-reorder.html");
    await ready(page);
    await expect(tab(page, "pool")).toBeFocused();
    await lift(page, "main");
    await over(page, "pool", 0.1);
    await page.mouse.up();
    await expect(page.getByText("Moves: 1")).toBeVisible();
    await expect(tab(page, "pool")).toBeFocused();
  });

  test("the row scrolls while a tab is held at its end", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/tabs-reorder.html?many");
    await ready(page);
    const list = page.getByRole("tablist");
    const box = await boxOf(list);
    await lift(page, "pool");
    await page.mouse.move(box.x + box.width - 4, box.y + 20);
    await expect
      .poll(() =>
        list.evaluate(
          (node) => node.scrollWidth - node.clientWidth - node.scrollLeft,
        ),
      )
      .toBeLessThan(2);
    await page.mouse.up();
    await expect.poll(async () => (await order(page)).at(-1)).toBe("pool");
    await expect(tab(page, "pool")).toBeInViewport({ ratio: 1 });
  });

  test("keys move the focused tab, and it stays in view", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/tabs-reorder.html?many");
    await ready(page);
    await page.keyboard.press("Control+Shift+End");
    await expect.poll(async () => (await order(page)).at(-1)).toBe("pool");
    await expect(tab(page, "pool")).toBeFocused();
    await expect(tab(page, "pool")).toBeInViewport({ ratio: 1 });
    for (let moves = 2; moves < 5; moves++) {
      await page.keyboard.press("Control+Shift+ArrowLeft");
      await expect(page.getByText(`Moves: ${moves}`)).toBeVisible();
      await expect(tab(page, "pool")).toBeFocused();
    }
    expect((await order(page)).indexOf("pool")).toBe(15);
  });

  test("the menu has no detectable accessibility violations", async ({
    page,
  }) => {
    await page.goto("/tabs-reorder.html");
    await ready(page);
    await tab(page, "commit").click({ button: "right" });
    await expect(
      page.getByRole("menuitem", { name: "Move right" }),
    ).toHaveAttribute("aria-disabled", "true");
    await parity(page).toHold("axe", { include: "#app" });
    await page.getByRole("menuitem", { name: "Move to start" }).click();
    await expect.poll(async () => (await order(page))[2]).toBe("commit");
    await expect(tab(page, "commit")).toBeFocused();
  });
});

test.describe("Tabs that move on touch", () => {
  async function open(browser: Browser, baseURL: string | undefined) {
    const context = await browser.newContext({
      baseURL,
      hasTouch: true,
      viewport: { width: 600, height: 600 },
    });
    const page = await context.newPage();
    await page.goto("/tabs-reorder.html?many");
    await ready(page);
    const client = await context.newCDPSession(page);
    const touch = (type: string, x = 0, y = 0) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    return { context, page, touch };
  }

  test("a swipe scrolls", async ({ browser, baseURL }) => {
    const { context, page, touch } = await open(browser, baseURL);
    await touch("touchStart", 400, 20);
    for (const x of [380, 360, 320, 280, 240, 200]) {
      await touch("touchMove", x, 20);
    }
    await touch("touchEnd");
    await expect
      .poll(() => page.getByRole("tablist").evaluate((node) => node.scrollLeft))
      .toBeGreaterThan(50);
    await expect(page.getByText("Moves: 0")).toBeVisible();
    await expect(label(page)).toHaveCount(0);
    await context.close();
  });

  test("a long press drags, or opens the menu", async ({
    browser,
    baseURL,
  }) => {
    const { context, page, touch } = await open(browser, baseURL);
    const from = await boxOf(tab(page, "consumer"));
    const to = await boxOf(tab(page, "pool"));
    await touch("touchStart", from.x + 20, 20);
    await expect(label(page)).toHaveText("consumer.go");
    for (const x of [from.x, to.x + 40, to.x + 10]) {
      await touch("touchMove", x, 20);
    }
    await expect(line(page)).toBeVisible();
    // Android asks for a menu during a long press.
    await tab(page, "consumer").dispatchEvent("contextmenu");
    await touch("touchEnd");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect.poll(async () => (await order(page))[2]).toBe("consumer");
    await expect(tab(page, "pool")).toHaveAttribute("aria-selected", "true");

    const held = await boxOf(tab(page, "pool"));
    await touch("touchStart", held.x + 20, 20);
    await expect(label(page)).toBeVisible();
    await touch("touchEnd");
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByText("Moves: 1")).toBeVisible();
    await context.close();
  });
});
