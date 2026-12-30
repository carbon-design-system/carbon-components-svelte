import type { Page } from "statius/test";
import { long, pool } from "./fixtures/code-editor-texts";
import { expect, test } from "./helpers/host";

const field = (page: Page) => page.getByTestId("editor");
const editor = (page: Page) =>
  page.locator(".bx--code-editor", { has: field(page) });
const caret = (page: Page) => page.getByTestId("caret");
const goTo = (page: Page) =>
  page.getByRole("button", { name: "Go to 17" }).click();

/** Not with End, which scrolls on a Mac. */
const caretBefore = (page: Page, text: string) =>
  field(page).evaluate((el, text) => {
    if (!(el instanceof HTMLTextAreaElement)) return;
    const at = el.value.indexOf(text);
    el.setSelectionRange(at, at);
  }, text);

/** How far the painted text of line 17 is from the field's own text. */
const drift = (page: Page) =>
  editor(page).evaluate((root) => {
    const area = root.querySelector("textarea");
    const line = [...root.querySelectorAll(".bx--code-editor__line")].find(
      (el) => el.textContent?.startsWith("17"),
    );
    const text = line?.querySelector(".bx--code-editor__text");
    if (!area || !line || !text) throw new Error("no line 17");
    const box = area.getBoundingClientRect();
    const { left, top } = text.getBoundingClientRect();
    const { paddingTop, lineHeight } = getComputedStyle(area);
    return {
      x: Math.abs(left - box.left),
      y: Math.abs(
        top -
          box.top -
          Number.parseFloat(paddingTop) -
          16 * Number.parseFloat(lineHeight),
      ),
      scrolled: area.scrollLeft + area.scrollTop,
      hidden: Math.max(0, area.scrollWidth - area.clientWidth),
    };
  });

/** Where the caret's line and column are, from the edges of what is in view. */
const room = (page: Page) =>
  editor(page).evaluate((root) => {
    const view = root
      .querySelector(".bx--code-editor__scroller")
      ?.getBoundingClientRect();
    const active = root.querySelector(".bx--code-editor__line--active");
    const line = active?.getBoundingClientRect();
    const text = active
      ?.querySelector(".bx--code-editor__text")
      ?.getBoundingClientRect();
    if (!view || !line || !text) throw new Error("no active line");
    return {
      above: line.top - view.top,
      below: view.bottom - line.bottom,
      after: view.right - text.right,
    };
  });

test("the painted text stands on the text of the field @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor.html");
  await goTo(page);
  await caretBefore(page, "\n  pools.set");
  await page.keyboard.type(" // one more reason, and a tab\t日本");
  const { x, y, scrolled, hidden } = await drift(page);
  expect(x).toBeLessThan(0.1);
  expect(y).toBeLessThan(0.1);
  expect(scrolled).toBe(0);
  expect(hidden).toBe(0);
});

test("the view follows the caret down and sideways @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor.html?count=2000&height=20rem");
  await goTo(page);
  for (let i = 0; i < 40; i++) await page.keyboard.press("ArrowDown");
  await expect(caret(page)).toHaveText(/^57:/);
  await expect.poll(async () => (await room(page)).below).toBeGreaterThan(0);
  expect((await room(page)).above).toBeGreaterThan(0);
  for (let i = 0; i < 45; i++) await page.keyboard.press("ArrowUp");
  await expect(caret(page)).toHaveText(/^12:/);
  await expect.poll(async () => (await room(page)).above).toBeGreaterThan(0);

  await page.setViewportSize({ width: 600, height: 700 });
  await goTo(page);
  await caretBefore(page, "\n  pools.set");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => (await room(page)).after).toBeGreaterThan(0);
  await caretBefore(page, "pool.on");
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(() =>
      editor(page).evaluate(
        (root) => root.querySelector(".bx--code-editor__scroller")?.scrollLeft,
      ),
    )
    .toBe(0);
});

test("the caret stays clear of the message at the end of its line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 984, height: 700 });
  await page.goto("/code-editor.html");
  await goTo(page);
  await caretBefore(page, "pool.on(");

  /** From the caret to the number or the message of its line. */
  const gap = () =>
    editor(page).evaluate((root) => {
      const line = root.querySelector(".bx--code-editor__line--active");
      const [number, text, message] = [...(line?.children ?? [])].map((el) =>
        el.getBoundingClientRect(),
      );
      const area = root.querySelector("textarea");
      if (!number || !text || !message || !area) throw new Error("no line");
      const { value, selectionStart } = area;
      const column =
        selectionStart - value.lastIndexOf("\n", selectionStart - 1);
      const length = line?.children[1]?.textContent?.length ?? 1;
      const x = text.left + ((column - 1) * text.width) / length;
      return Math.min(x - number.right, message.left - x);
    });

  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 5; j++) await page.keyboard.press("ArrowRight");
    await expect.poll(gap).toBeGreaterThanOrEqual(0);
  }
});

test("a message longer than its share of the line ends in an ellipsis", async ({
  page,
}) => {
  const cut = () =>
    editor(page).evaluate((root) =>
      [...root.querySelectorAll(".bx--code-editor__message .bx--tag__label")]
        .map((el) => el.scrollWidth > el.clientWidth)
        .at(-1),
    );
  await page.setViewportSize({ width: 984, height: 700 });
  await page.goto("/code-editor.html");
  await expect.poll(cut).toBe(false);
  await page.setViewportSize({ width: 720, height: 700 });
  await page.goto("/code-editor.html?long");
  await expect.poll(cut).toBe(true);
});

test("a long file has only the lines in view in the page", async ({ page }) => {
  await page.goto("/code-editor.html?count=5000");
  const lines = editor(page).locator(".bx--code-editor__line");
  expect(await lines.count()).toBeLessThan(90);
  await expect(field(page)).toHaveValue(long(5000));
  await editor(page).evaluate((root) => {
    root.querySelector(".bx--code-editor__scroller")?.scrollTo(0, 1e6);
  });
  await expect(lines.last()).toContainText("5000");
  expect(await lines.count()).toBeLessThan(90);
});

test("undo takes back a fix and an indent @webkit", async ({ page }) => {
  await page.goto("/code-editor.html");
  await page.getByRole("button", { name: "Use 30_000" }).click();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue(pool.replace('"30s"', "30_000"));
  await expect(caret(page)).toHaveText("14:30");
  await page.keyboard.press("Tab");
  await expect(field(page)).toHaveValue(/30_000 +,/);
  for (let i = 0; i < 4; i++) await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue(pool);
});

test("undo takes back a new line and its indent", async ({ page }) => {
  await page.goto("/code-editor.html");
  await goTo(page);
  await caretBefore(page, "log.eror");
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveValue(/=> \n {2,4}log\.eror/);
  for (let i = 0; i < 2; i++) await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue(pool);
});

test("Escape, then Tab, leaves a field where Tab indents", async ({ page }) => {
  await page.goto("/code-editor.html");
  await goTo(page);
  await page.keyboard.press("Tab");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).not.toHaveValue(pool);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Tab");
  await expect(field(page)).not.toBeFocused();
});

test("Tab moves on by default", async ({ page }) => {
  await page.goto("/code-editor.html?plain");
  await goTo(page);
  await page.keyboard.press("Tab");
  await expect(field(page)).not.toBeFocused();
  await expect(field(page)).toHaveValue(pool);
});

test("a narrow field has the problem below the code", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/code-editor.html");
  await expect(page.getByText("Needs a number of milliseconds")).toHaveCount(2);
  const line = editor(page).getByRole("button", { name: "Line 14" });
  await line.click();
  await expect(caret(page)).toHaveText("14:24");
  await goTo(page);
  await editor(page).getByRole("button", { name: "Line 17" }).click();
  await expect(caret(page)).toHaveText("17:35");
});

test("the painted text follows a form reset", async ({ page }) => {
  await page.goto("/code-editor.html");
  const query = page.getByTestId("form");
  const painted = page
    .locator(".bx--code-editor", { has: query })
    .locator(".bx--code-editor__lines");
  await query.fill("[]");
  await expect(painted).toHaveText(/1\s*\[\]/);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(query).toHaveValue("");
  await expect(painted).toHaveText("1");
});

test("in forced colors the field shows its own text", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/code-editor.html");
  const fill = (selector: string) =>
    editor(page)
      .locator(selector)
      .first()
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue("-webkit-text-fill-color"),
      );
  expect(await fill("textarea")).not.toBe("rgba(0, 0, 0, 0)");
  expect(await fill('[class^="tok-"]')).toBe("rgba(0, 0, 0, 0)");
});
