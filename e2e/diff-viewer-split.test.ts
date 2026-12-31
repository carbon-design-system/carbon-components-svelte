import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const diffOf = (page: Page) => page.getByTestId("diff");
const codeOf = (page: Page) => diffOf(page).getByRole("region");

/** The lines with `text`, from left to right. */
const readLines = (page: Page, text: string) =>
  codeOf(page).evaluate(
    (code, text) =>
      [...code.querySelectorAll(".bx--code-line")]
        .filter((line) => line.textContent?.includes(text))
        .map((line) => line.getBoundingClientRect())
        .filter((box) => box.width > 0)
        .map(({ left, top, width, height }) => ({ left, top, width, height }))
        .sort((a, b) => a.left - b.left),
    text,
  );

/** Drag from the start of one text to the end of another, `side` of two. */
async function drag(page: Page, from: string, to: string, side: number) {
  const [start, end] = [
    (await readLines(page, from))[side],
    (await readLines(page, to))[side],
  ];
  await page.mouse.move(start.left + 40, start.top + 10);
  await page.mouse.down();
  await page.mouse.move(end.left + 200, end.top + 5);
  await page.mouse.move(end.left + end.width - 4, end.top + end.height - 5);
  await page.mouse.up();
}

const selected = (page: Page) =>
  page.evaluate(() => getSelection()?.toString().split("\n"));

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/diff-viewer-split.html");
  await expect(codeOf(page)).toBeVisible();
});

test("a line stands beside the one it became, and wraps on its own side", async ({
  page,
}) => {
  const [was, is] = await readLines(page, "return BACKOFF.multipliedBy(");
  expect(was.left).toBe(0);
  expect(is.left).toBe(600);
  expect(is.top).toBe(was.top);
  const [comment] = await readLines(page, "// Waits longer");
  const [added] = await readLines(page, "if (attempt > MAX");
  expect(added.top).toBe(comment.top);
  expect(added.height).toBe(40);
  expect(comment.height).toBe(40);
  expect(
    await codeOf(page).evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
});

test("a narrower diff is one column", async ({ page }) => {
  await page.setViewportSize({ width: 1055, height: 800 });
  const lines = await readLines(page, "import java.util.Set;");
  expect(lines).toHaveLength(1);
  expect(lines[0].width).toBe(1055);
});

test("a selection stays on the side it starts on @webkit", async ({ page }) => {
  await drag(page, "import java.time.Duration;", "/** When a payment", 0);
  expect(await selected(page)).toEqual([
    "import java.time.Duration;",
    "import java.util.Set;",
    "  ",
    "/** When a payment is sent again. */",
  ]);

  await drag(page, "import java.time.Duration;", "/** When a payment", 1);
  expect(await selected(page)).toEqual([
    "import java.time.Duration;",
    "import java.util.Map;",
    "import java.util.Set;",
    "  ",
    "/** When a payment is sent again. */",
  ]);
});

test("a change is selected on one side, with its empty lines @webkit", async ({
  page,
}) => {
  await drag(page, "Duration next(int", "return BACKOFF.multipliedBy(", 0);
  expect(await selected(page)).toEqual([
    "  Duration next(int attempt) {",
    "    // Waits longer after each attempt.",
    "    return BACKOFF.multipliedBy(attempt);",
  ]);

  const [, start] = await readLines(page, "Duration next(int");
  await page.mouse.move(start.left + 40, start.top - 50);
  await page.mouse.down();
  await page.mouse.move(start.left + 300, start.top);
  await page.mouse.move(start.left + 560, start.top + 10);
  await page.mouse.up();
  expect(await selected(page)).toEqual([
    "  }",
    "",
    "",
    "  Duration next(int attempt) {",
  ]);
});

test("everything selected has each line once, as in one column @webkit", async ({
  page,
}) => {
  await drag(page, "import java.time.Duration;", "/** When a payment", 0);
  await page.keyboard.press("ControlOrMeta+a");
  const lines = (await selected(page)) ?? [];
  expect(
    lines.filter((line) => line === "import java.time.Duration;"),
  ).toHaveLength(1);
  expect(lines).toContain("import java.util.Map;");
  const removed = lines.indexOf("    return BACKOFF.multipliedBy(attempt);");
  expect(lines[removed + 1]).toContain("if (attempt > MAX_BACKOFF_ATTEMPTS)");
});

test("a fold opens on both sides", async ({ page }) => {
  await codeOf(page).getByRole("button").first().click();
  const lines = await readLines(page, "final class RetryPolicy");
  expect(lines.map(({ left }) => left)).toEqual([0, 600]);
  expect(lines[0].top).toBe(lines[1].top);
  await expect(codeOf(page).locator(":focus")).toContainText(
    "final class RetryPolicy",
  );
});

test("an added line keeps its edge in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const edges = await codeOf(page).evaluate((code) =>
    ["added", "removed"].map((change) => {
      const line = code.querySelector(`.bx--code-line--${change}`);
      return line && getComputedStyle(line).borderLeftStyle;
    }),
  );
  expect(edges).toEqual(["solid", "double"]);
});

testAxeInThemes();
