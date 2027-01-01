import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const diffOf = (page: Page) => page.getByTestId("diff");
const codeOf = (page: Page) => diffOf(page).getByRole("region");

const LONG = "if (attempt > MAX_BACKOFF_ATTEMPTS)";

/** Boxes of the first line that starts with `text`, and of its gutter. */
const readLine = (page: Page, text: string) =>
  codeOf(page).evaluate((code, text) => {
    const line = [...code.querySelectorAll(".bx--code-line")].find((el) =>
      el.textContent?.includes(text),
    );
    if (!line) throw new Error(`no line with ${text}`);
    const { height, left, right } = line.getBoundingClientRect();
    return { height, left, right, edge: getComputedStyle(line).borderLeft };
  }, text);

test("no accessibility violations", async ({ page }) => {
  await page.goto("/diff-viewer.html");
  await expect(diffOf(page)).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});

test("a long line scrolls under its numbers, with its tint to the end", async ({
  page,
}) => {
  await page.setViewportSize({ width: 760, height: 800 });
  await page.goto("/diff-viewer.html");
  const code = codeOf(page);
  await expect(code).toBeVisible();
  const { height, right } = await readLine(page, LONG);
  expect(height).toBe(20);
  const short = await readLine(page, "import java.util.Map;");
  expect(short.right).toBe(right);

  const fold = code.getByRole("button").first();
  const foldStart = async () =>
    Math.abs((await fold.boundingBox())?.x ?? Number.NaN);
  expect(await foldStart()).toBeLessThan(1);
  await code.evaluate((el) => {
    el.scrollLeft = 1000;
  });
  expect(await code.evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
  expect(await foldStart()).toBeLessThan(1);
});

test("a narrow diff wraps a long line, with its edge along all rows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/diff-viewer.html");
  const code = codeOf(page);
  await expect(code).toBeVisible();
  expect(await code.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const { height, edge } = await readLine(page, LONG);
  expect(height).toBeGreaterThan(40);
  expect(edge).toContain("3px solid");
  expect(edge).not.toContain("rgba(0, 0, 0, 0)");
});

test("a wrapped line goes on further in than it starts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/diff-viewer.html");
  await expect(codeOf(page)).toBeVisible();
  const { indent, character } = await codeOf(page).evaluate((code, text) => {
    const line = [...code.querySelectorAll(".bx--code-line")].find((el) =>
      el.textContent?.includes(text),
    );
    if (!line) throw new Error(`no line with ${text}`);
    const range = document.createRange();
    range.selectNodeContents(line);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1);
    const top = Math.min(...rects.map((r) => r.top));
    const start = (rows: DOMRect[]) => Math.min(...rows.map((r) => r.left));
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && !node.textContent?.includes("if")) node = walker.nextNode();
    if (!node) throw new Error("no word");
    const at = node.textContent?.indexOf("if") ?? 0;
    range.setStart(node, at);
    range.setEnd(node, at + 2);
    const word = range.getBoundingClientRect();
    return {
      indent: start(rects.filter((r) => r.top > top + 10)) - word.left,
      character: word.width / 2,
    };
  }, LONG);
  expect(indent).toBeCloseTo(2 * character, 0);
});

test("copied lines are the code alone", async ({ page }) => {
  await page.goto("/diff-viewer.html");
  await expect(codeOf(page)).toBeVisible();
  const copied = await codeOf(page).evaluate((code) => {
    const lines = code.querySelectorAll(".bx--code-line");
    const selection = getSelection();
    selection?.setBaseAndExtent(
      lines[2],
      0,
      lines[4],
      lines[4].childNodes.length,
    );
    return selection?.toString();
  });
  expect(copied).toBe(
    "import java.time.Duration;\nimport java.util.Map;\nimport java.util.Set;",
  );
});

test("the code keeps its direction in a page from right to left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 760, height: 800 });
  await page.goto("/diff-viewer.html");
  await page.evaluate(() => {
    document.dir = "rtl";
  });
  await expect(codeOf(page)).toBeVisible();
  expect(await codeOf(page).evaluate((el) => el.scrollLeft)).toBe(0);
  const code = await codeOf(page).boundingBox();
  expect((await readLine(page, LONG)).left).toBe(code?.x);
});

test("a fold opens with the keyboard, and the ring shows on its first line", async ({
  page,
}) => {
  await page.goto("/diff-viewer.html");
  const code = codeOf(page);
  const ring = diffOf(page).locator(".bx--diff-viewer__focus");
  await expect(ring).toHaveCSS("outline-style", "none");
  await diffOf(page).getByRole("checkbox").focus();
  await page.keyboard.press("Tab");
  await expect(code).toBeFocused();
  await expect(ring).toHaveCSS("outline-style", "solid");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const line = code.locator(".bx--code-line:focus");
  await expect(line).toContainText("final class RetryPolicy");
  // The gutter covers a ring on the line itself.
  expect(
    await line.evaluate(
      (node) => getComputedStyle(node, "::after").outlineStyle,
    ),
  ).toBe("solid");
  await expect(code.getByRole("button")).toHaveCount(1);
});

test("added and removed lines keep apart in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/diff-viewer.html");
  await expect(codeOf(page)).toBeVisible();
  const edges = await codeOf(page).evaluate((code) =>
    ["added", "removed"].map((change) => {
      const line = code.querySelector(`.bx--code-line--${change}`);
      return line && getComputedStyle(line, "::before").borderLeftStyle;
    }),
  );
  expect(edges).toEqual(["solid", "double"]);
});

test("a step goes to the next change, below the sticky header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 240 });
  await page.goto("/diff-viewer.html");
  const header = diffOf(page).locator(".bx--diff-viewer__header");
  const line = codeOf(page).locator(".bx--code-line:focus");
  const next = diffOf(page).getByRole("button", { name: "Next change" });

  await next.click();
  await expect(line).toContainText("import java.util.Map");
  await next.click();
  await expect(line).toContainText("Waits longer");
  const bar = await header.boundingBox();
  const box = await line.boundingBox();
  expect(bar?.y).toBe(0);
  expect(box?.y).toBeGreaterThanOrEqual(bar?.height ?? 0);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(240);

  await page.keyboard.press("F7");
  await expect(line).toContainText("import java.util.Map");
  await page.keyboard.press("Shift+F7");
  await expect(line).toContainText("Waits longer");
});

test("Shift+Tab goes to a button below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 240 });
  await page.goto("/diff-viewer.html");
  const folds = diffOf(page).locator(".bx--diff-viewer__fold");
  const header = diffOf(page).locator(".bx--diff-viewer__header");
  await folds.nth(1).focus();
  // At the edge of the window, so the browser takes it for in view.
  await folds.nth(0).evaluate((fold) => {
    scrollBy(0, fold.getBoundingClientRect().top);
  });
  await page.keyboard.press("Shift+Tab");
  await expect(folds.nth(0)).toBeFocused();
  const bar = await header.boundingBox();
  expect(bar?.y).toBe(0);
  expect((await folds.nth(0).boundingBox())?.y).toBeGreaterThanOrEqual(
    bar?.height ?? 0,
  );
});
