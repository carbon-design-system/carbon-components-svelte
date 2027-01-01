import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

const code = (page: Page) => page.getByLabel("instant-payments.yaml");

/** The painted edges of the lines in the page, as `line:kind`. */
const marks = (page: Page) =>
  page
    .locator(".bx--code-editor__number")
    .evaluateAll((numbers) =>
      numbers.flatMap((el) =>
        ["added", "changed", "gap-above", "gap-below"]
          .filter((kind) =>
            el.classList.contains(`bx--code-editor__number--${kind}`),
          )
          .map((kind) => `${el.textContent}:${kind}`),
      ),
    );

/** The caret's line, and its distance to the edges of what is in view. */
const place = (page: Page) =>
  page.locator(".bx--code-editor").evaluate((root) => {
    const view = root
      .querySelector(".bx--code-editor__scroller")
      ?.getBoundingClientRect();
    const line = root.querySelector(".bx--code-editor__line--active");
    const box = line?.getBoundingClientRect();
    if (!view || !line || !box) throw new Error("no active line");
    return {
      number: Number(
        line.querySelector(".bx--code-editor__number")?.textContent,
      ),
      above: box.top - view.top,
      below: view.bottom - box.bottom,
    };
  });

test("undo and typing back take the edge of a line away @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor-changes.html");
  const before = await marks(page);
  expect(before.slice(0, 4)).toEqual([
    "8:changed",
    "14:changed",
    "20:gap-above",
    "28:added",
  ]);
  await code(page).evaluate((el) => {
    if (!(el instanceof HTMLTextAreaElement)) return;
    const end = el.value.indexOf("\n");
    el.setSelectionRange(end, end);
  });
  await code(page).focus();
  await page.keyboard.type("x");
  await expect.poll(() => marks(page)).toEqual(["1:changed", ...before]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(code(page)).toHaveValue(/^groups:\n/);
  await expect.poll(() => marks(page)).toEqual(before);

  await page.keyboard.type("x");
  await expect.poll(() => marks(page)).toEqual(["1:changed", ...before]);
  await page.keyboard.press("Backspace");
  await expect.poll(() => marks(page)).toEqual(before);
});

test("a step stays where the change is in view, and else has it in the middle @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor-changes.html?count=2000");
  await expect(page.getByText("20 changes")).toBeVisible();
  const scrollTop = () =>
    page.locator(".bx--code-editor__scroller").evaluate((el) => el.scrollTop);

  await page.getByRole("button", { name: "Next" }).click();
  await expect.poll(() => place(page).then((p) => p.number)).toBe(51);
  const first = await place(page);
  expect(Math.abs(first.above - first.below)).toBeLessThan(2);

  // In view with less than 60px below it, and then with more.
  for (const [below, moves] of [
    [50, true],
    [70, false],
  ] as const) {
    await page.keyboard.press("F7");
    await expect.poll(() => place(page).then((p) => p.number)).toBe(151);
    await page.keyboard.press("Shift+F7");
    await expect.poll(() => place(page).then((p) => p.number)).toBe(51);
    const top = await page
      .locator(".bx--code-editor__scroller")
      .evaluate((el, below) => {
        el.scrollTop = 8 + 51 * 20 + below - el.clientHeight;
        return el.scrollTop;
      }, below);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("F7");
    await expect.poll(() => place(page).then((p) => p.number)).toBe(51);
    expect((await scrollTop()) !== top).toBe(moves);
  }

  // Around at the ends.
  await page.getByRole("button", { name: "Previous" }).click();
  await expect.poll(() => place(page).then((p) => p.number)).toBe(1951);
});

for (const theme of ["white", "g100"]) {
  test(`its fields have no accessibility violations in ${theme}`, async ({
    page,
  }) => {
    await page.goto("/code-editor-changes.html?view=fields");
    await setTheme(page, theme);
    await parity(page).toHold("axe", {
      include: "#app",
      exclude: ".bx--code-editor--disabled",
    });
  });
}
