import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { nextFrames } from "./helpers/timers";

const handle = (page: Page, name: string) =>
  page.getByRole("button", { name: `Change ${name}`, exact: true });
const tile = (page: Page, name: string) =>
  page.locator(".bx--dashboard-grid__item").filter({ has: handle(page, name) });
const names = async (page: Page) =>
  (await page.locator(".bx--dashboard-grid h3").allTextContents()).map((name) =>
    name.trim(),
  );
const lifted = (page: Page) => page.locator(".bx--dashboard-grid__lifted");
const line = (page: Page) => page.locator(".bx--dashboard-grid__line");

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: ReturnType<typeof tile>): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box");
  return box;
}

/** The boxes of the tiles, in order. */
const boxesOf = (page: Page): Promise<Box[]> =>
  page.locator(".bx--dashboard-grid__item").evaluateAll((items) =>
    items.map((item) => {
      const { x, y, width, height } = item.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

const middle = ({ y, height }: Box) => y + height / 2;

test.describe("dashboard grid", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/dashboard-grid.html");
      await expect(handle(page, "Payments by hour")).toBeVisible();
    });

    testAxeInThemes();
  });

  for (const [width, rows] of [
    [1280, [4, 2, 2, 1]],
    [800, [2, 2, 1, 1, 1, 1, 1]],
    [390, [1, 1, 1, 1, 1, 1, 1, 1, 1]],
  ] as const) {
    test(`the tiles of a row have one height at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/dashboard-grid.html?view");
      await expect(
        page.locator(".bx--dashboard-grid h3 >> nth=0"),
      ).toBeVisible();
      const byRow = new Map<number, number[]>();
      for (const { y, height } of await boxesOf(page)) {
        byRow.set(y, [...(byRow.get(y) ?? []), height]);
      }
      expect([...byRow.values()].map((heights) => heights.length)).toEqual([
        ...rows,
      ]);
      for (const heights of byRow.values()) {
        expect(new Set(heights).size).toBe(1);
      }
      await expect(page.locator(".bx--dashboard-grid__handle")).toHaveCount(0);
    });
  }

  for (const [columns, viewport, query] of [
    [4, 1280, ""],
    [2, 800, ""],
    [4, 1280, "rtl"],
    [2, 800, "rtl"],
  ] as const) {
    test(`a tile of each width lands where the line is, ${columns} columns ${query}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport, height: 2000 });
      await page.goto(`/dashboard-grid.html?${query}`);
      await expect(handle(page, "Banks")).toBeVisible();
      const rtl = query === "rtl";
      const seen = new Set<string>();

      const drops = ["Payments", "Settlement time", "Payments by hour", "Banks"]
        .flatMap((name) =>
          Array.from({ length: 9 }, (_, at) =>
            [0.2, 0.8].map((part) => ({ name, at, part })),
          ),
        )
        .flat();

      const step = async (left: typeof drops): Promise<void> => {
        const [drag, ...rest] = left;
        if (!drag) return;
        const { name, at, part } = drag;
        const order = await names(page);
        const boxes = await boxesOf(page);
        const from = await boxOf(handle(page, name));
        const target = boxes[at];
        await page.mouse.move(from.x + 16, from.y + 16);
        await page.mouse.down();
        await page.mouse.move(from.x + 16, from.y + 26);
        await page.mouse.move(
          target.x + target.width * part,
          target.y + target.height * part,
        );
        await expect(lifted(page)).toBeVisible();
        await nextFrames(page);
        const shown = (await line(page).count())
          ? await boxOf(line(page))
          : null;
        await page.mouse.up();
        await expect(lifted(page)).toHaveCount(0);

        const label = `${name} over ${order[at]} at ${part}`;
        const after = await names(page);
        const landed = await boxesOf(page);
        const index = after.indexOf(name);
        if (!shown) {
          expect([label, after]).toEqual([label, order]);
          return step(rest);
        }
        expect([label, after]).not.toEqual([label, order]);

        const row = middle(landed[index]);
        const isWith = (other: number) =>
          landed[other] !== undefined && middle(landed[other]) === row;
        const old = (other: number) => boxes[order.indexOf(after[other])];
        if (shown.height === 2) {
          seen.add("across");
          expect([label, isWith(index - 1), isWith(index + 1)]).toEqual([
            label,
            false,
            false,
          ]);
          return step(rest);
        }
        const x = shown.x + 1;
        const isBeside = (other: number, end: boolean) => {
          const box = old(other);
          if (!box || Math.abs(middle(box) - middle(shown)) > 1) return false;
          const edge = end === rtl ? box.x - 8 : box.x + box.width + 8;
          return Math.abs(edge - x) < 1;
        };
        const behind = isBeside(index - 1, true);
        const ahead = isBeside(index + 1, false);
        expect([label, behind || ahead]).toEqual([label, true]);
        // Between two tiles of a row, neither may be left beside a wide one.
        if (behind === ahead) {
          seen.add("between");
          return step(rest);
        }
        seen.add(behind ? "end" : "start");
        expect([label, isWith(behind ? index - 1 : index + 1)]).toEqual([
          label,
          true,
        ]);
        return step(rest);
      };
      await step(drops);
      expect([...seen].sort()).toEqual(["across", "between", "end", "start"]);
    });
  }

  test("a drop moves the tile, focuses its handle and says so", async ({
    page,
  }) => {
    await page.goto("/dashboard-grid.html");
    const from = await boxOf(tile(page, "Rejected by reason"));
    const to = await boxOf(tile(page, "Settled within 10 s"));
    // Any part of a tile, and its content doesn't react.
    await page.mouse.move(from.x + 40, from.y + 80);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width - 20, to.y + 40);
    await expect(line(page)).toBeVisible();
    expect(await names(page)).toHaveLength(9);
    await page.mouse.up();
    await expect(handle(page, "Rejected by reason")).toBeFocused();
    await expect(handle(page, "Rejected by reason")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect((await names(page))[2]).toBe("Rejected by reason");
    await expect(
      page.getByText("Rejected by reason moved, 3 of 9"),
    ).toBeAttached();
  });

  test("Escape, and a drop outside or on its own place, move nothing", async ({
    page,
  }) => {
    await page.goto("/dashboard-grid.html");
    const order = await names(page);
    const from = await boxOf(handle(page, "Value"));
    const to = await boxOf(tile(page, "Payments"));
    const take = async () => {
      await page.mouse.move(from.x + 16, from.y + 16);
      await page.mouse.down();
      await page.mouse.move(from.x + 10, from.y + 24);
      await expect(lifted(page)).toBeVisible();
      await expect(line(page)).toHaveCount(0);
    };
    await take();
    await page.mouse.up();
    await expect(lifted(page)).toHaveCount(0);
    expect(await names(page)).toEqual(order);

    await take();
    await page.mouse.move(to.x + 20, to.y + 20);
    await expect(line(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(lifted(page)).toHaveCount(0);
    await page.mouse.up();
    expect(await names(page)).toEqual(order);
  });

  test("what is dragged stays 8px inside the window", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/dashboard-grid.html");
    const from = await boxOf(handle(page, "Rejected"));
    await page.mouse.move(from.x + 16, from.y + 16);
    await page.mouse.down();
    await page.mouse.move(40, from.y + 40);
    await expect(lifted(page)).toBeVisible();
    await nextFrames(page);
    expect((await boxOf(lifted(page))).x).toBe(8);
    await page.mouse.move(388, from.y + 40);
    await nextFrames(page);
    const box = await boxOf(lifted(page));
    expect(box.x + box.width).toBe(382);
    await page.mouse.up();
  });

  test("one column has no widths in its menu", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/dashboard-grid.html");
    await handle(page, "Rejected").click();
    const menu = page.getByRole("menu", { name: "Change Rejected" });
    await expect(menu.getByRole("menuitem")).toHaveCount(3);
    await expect(menu.getByRole("menuitemradio")).toHaveCount(0);
    await expect
      .poll(async () => {
        const { x, width } = await boxOf(menu);
        return x >= 0 && x + width <= 320;
      })
      .toBe(true);
  });

  test("the keyboard sets a width, removes a tile and finds a new one", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await page.goto("/dashboard-grid.html");
    await handle(page, "Settlement time").focus();
    await page.keyboard.press("Enter");
    const wide = page.getByRole("menuitemradio", { name: "Full width" });
    await expect(wide).toBeVisible();
    await wide.click();
    await expect(handle(page, "Settlement time")).toBeFocused();
    await expect(page.getByText("Settlement time, full width")).toBeAttached();
    const list = await boxOf(page.locator(".bx--dashboard-grid__list"));
    expect((await boxOf(tile(page, "Settlement time"))).width).toBe(list.width);

    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await expect(handle(page, "Liquidity")).toBeFocused();
    await expect(page.getByText("Settlement time removed")).toBeAttached();

    await page.getByRole("button", { name: "Add tile" }).click();
    await expect(handle(page, "Fees")).toBeFocused();
    await nextFrames(page);
    const { y, height } = await boxOf(tile(page, "Fees"));
    expect(y + height).toBeLessThanOrEqual(500);
  });
});

test("a finger moves a tile by its handle, not by the tile", async ({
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
  await page.goto("/dashboard-grid.html");
  await expect(handle(page, "Value")).toBeVisible();
  const client = await context.newCDPSession(page);
  const touch = (type: string, x: number, y: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const target = await boxOf(tile(page, "Settled within 10 s"));
  const from = await boxOf(tile(page, "Value"));

  await touch("touchStart", from.x + 60, from.y + 60);
  await touch("touchMove", from.x + 60, from.y + 100);
  await nextFrames(page);
  await expect(lifted(page)).toHaveCount(0);
  await touch("touchEnd", 0, 0);

  const grip = await boxOf(handle(page, "Value"));
  await touch("touchStart", grip.x + 16, grip.y + 16);
  await touch("touchMove", grip.x + 16, grip.y + 40);
  await expect(lifted(page)).toBeVisible();
  await touch("touchMove", target.x + 100, target.y + 10);
  await expect(line(page)).toBeVisible();
  await touch("touchEnd", 0, 0);
  await expect(lifted(page)).toHaveCount(0);
  expect((await names(page)).slice(0, 3)).toEqual([
    "Payments",
    "Value",
    "Settled within 10 s",
  ]);
  await context.close();
});
