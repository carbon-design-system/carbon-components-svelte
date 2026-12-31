import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const code = (page: Page) => page.getByRole("region");
const lineWith = (page: Page, text: string, side = 0) =>
  code(page)
    .locator(".bx--code-line:visible")
    .filter({ hasText: text })
    .nth(side);
const boxOf = (page: Page, name: string) =>
  page
    .getByRole("group", { name })
    .evaluate((group) =>
      (
        group.closest(".bx--diff-viewer__details") ?? group
      ).getBoundingClientRect(),
    );
const selected = (page: Page) =>
  page.evaluate(() => getSelection()?.toString().split("\n") ?? []);

async function drag(
  page: Page,
  from: ReturnType<typeof lineWith>,
  to: ReturnType<typeof lineWith>,
) {
  const start = await from.boundingBox();
  const end = await to.boundingBox();
  if (!start || !end) throw new Error("not in view");
  await page.mouse.move(start.x + 40, start.y + 10);
  await page.mouse.down();
  await page.mouse.move(end.x + 200, end.y + 5);
  await page.mouse.move(end.x + end.width - 4, end.y + end.height - 5);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1100 });
});

test("each side has its own below its half, in one row", async ({ page }) => {
  await page.goto("/diff-viewer-details.html");
  const was = await boxOf(page, "Removed line 14");
  const is = await boxOf(page, "Added line 17");
  expect([was.left, was.right]).toEqual([0, 600]);
  expect([is.left, is.right]).toEqual([600, 1200]);
  expect([was.top, was.bottom]).toEqual([is.top, is.bottom]);
  const line = await lineWith(page, "ofMinutes(10)").boundingBox();
  expect(line && line.y + line.height).toBe(is.top);
});

test("a form keeps its text and the focus in one column and two", async ({
  page,
}) => {
  await page.goto("/diff-viewer-details.html?notes=form");
  const form = page.getByRole("textbox", { name: "Comment" });
  await form.click();
  await page.keyboard.type("Why 30?");
  await page.setViewportSize({ width: 800, height: 900 });
  await page.keyboard.type(" Or");
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.keyboard.type(" 60?");
  await expect(form).toHaveValue("Why 30? Or 60?");
});

for (const [view, side] of [
  ["one", 0],
  ["split", 1],
] as const) {
  test(`a copy of code leaves out what stands between, ${view} @webkit`, async ({
    page,
  }) => {
    await page.goto(`/diff-viewer-details.html?view=${view}`);
    await drag(
      page,
      lineWith(page, "/** The slowest"),
      lineWith(page, "MeterRegistry meters;", side),
    );
    const copied = await page.evaluate(() => {
      let text: string | undefined;
      document.addEventListener(
        "copy",
        (event) => {
          text = event.clipboardData?.getData("text/plain");
        },
        { once: true },
      );
      document.execCommand("copy");
      return text?.split("\n");
    });
    expect(copied).toEqual([
      "  /** The slowest reservation of the last 30 days took 1.9 s. */",
      "  static final Duration SOCKET_LIMIT = Duration.ofSeconds(3);",
      "",
      "  static final Duration MAX_LIFETIME = Duration.ofMinutes(10);",
      "",
      "  private final Settings settings;",
      "  private final MeterRegistry meters;",
    ]);
  });
}

test("text in a comment can be selected after code of the other side @webkit", async ({
  page,
}) => {
  await page.goto("/diff-viewer-details.html");
  await drag(
    page,
    lineWith(page, "CHECKOUT_LIMIT"),
    lineWith(page, "CHECKOUT_LIMIT"),
  );
  await page.getByText("redials").dblclick({ position: { x: 20, y: 8 } });
  expect(await selected(page)).toEqual(["ledger"]);
});

test("text in a comment can be selected by a drag after code across it @webkit", async ({
  page,
}) => {
  await page.goto("/diff-viewer-details.html");
  await drag(
    page,
    lineWith(page, "/** The slowest"),
    lineWith(page, "MeterRegistry meters;", 1),
  );
  const box = await page.getByText("redials").boundingBox();
  if (!box) throw new Error("not in view");
  await page.mouse.move(box.x + 1, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 10);
  await page.mouse.move(box.x + 120, box.y + 10);
  await page.mouse.up();
  expect((await selected(page)).join()).toMatch(/^ledger-writer/);
});

test("stays in view beside a long line", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/diff-viewer-details.html?notes=socket&long");
  const width = await code(page).evaluate((el) => {
    el.scrollLeft = 60;
    return el.scrollWidth;
  });
  const { left, right } = await boxOf(page, "Added line 15");
  expect(left).toBeCloseTo(0, 0);
  expect(right).toBeCloseTo(700, 0);
  expect(width).toBeGreaterThan(760);
  expect(width).toBeLessThan(1300);
});

test("has the direction of the page, beside code from left to right", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/diff-viewer-details.html?notes=socket");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const directions = await code(page).evaluate((el) =>
    [".bx--diff-viewer__detail", ".bx--code-line"].map((selector) => {
      const node = el.querySelector(selector);
      return node && getComputedStyle(node).direction;
    }),
  );
  expect(directions).toEqual(["rtl", "ltr"]);
  const line = await lineWith(page, "CHECKOUT_LIMIT").boundingBox();
  expect(line?.x).toBe(0);
});

test("a fold opens around the line of a new item", async ({ page }) => {
  await page.goto("/diff-viewer-details.html?notes=form&controls");
  await expect(lineWith(page, "@Bean")).toHaveCount(0);
  await page.getByRole("button", { name: "Add a thread" }).click();
  await expect(page.getByRole("group", { name: "Line 25" })).toBeVisible();
  await expect(lineWith(page, "@Bean")).toBeVisible();
});

testAxeInThemes();
