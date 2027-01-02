import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { nextFrames } from "./helpers/timers";

const boxOf = (page: Page) => page.getByTestId("diff").getByRole("region");
const lineOf = (page: Page, row: number) =>
  boxOf(page).locator(`[data-line="${row}"]`);

const countLines = (page: Page) =>
  boxOf(page).evaluate((box) => box.querySelectorAll("[data-line]").length);

/** The line at the top of the box, and how far down it is. */
const readTop = (page: Page) =>
  boxOf(page).evaluate((box) => {
    const { top } = box.getBoundingClientRect();
    for (const line of box.querySelectorAll<HTMLElement>("[data-line]")) {
      const rect = line.getBoundingClientRect();
      if (rect.bottom > top + 1) {
        return { row: Number(line.dataset.line), y: rect.top - top };
      }
    }
    throw new Error("no line in view");
  });

const placeOf = (page: Page, row: number) =>
  lineOf(page, row).evaluate((line) => {
    const box = line.closest(".bx--diff-viewer__scroller");
    if (!box) throw new Error("no box");
    return line.getBoundingClientRect().top - box.getBoundingClientRect().top;
  });

async function scrollBy(page: Page, top: number) {
  await boxOf(page).evaluate((box, top) => box.scrollBy(0, top), top);
  await nextFrames(page);
}

/** Whether all of the element with the focus is in view. */
const isFocusInView = (page: Page) =>
  boxOf(page).evaluate((box) => {
    const focused = document.activeElement?.getBoundingClientRect();
    const { top, bottom } = box.getBoundingClientRect();
    return !!focused && focused.top >= top - 1 && focused.bottom <= bottom + 1;
  });

test("a long diff draws the lines near the ones in view", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html");
  await expect(lineOf(page, 0)).toBeVisible();
  await nextFrames(page);
  expect(await countLines(page)).toBeLessThan(150);
  const size = () =>
    boxOf(page).evaluate((box) => [box.scrollWidth, box.scrollHeight]);
  const before = await size();

  await scrollBy(page, 30_000);
  expect(await countLines(page)).toBeLessThan(150);
  expect(await size()).toEqual(before);
  await expect(lineOf(page, 0)).toHaveCount(0);

  await scrollBy(page, 1_000_000);
  await expect(boxOf(page)).toContainText("// added after 2999");
});

test("a diff without a limit, or with fewer lines, is all in the page", async ({
  page,
}) => {
  await page.goto("/diff-viewer-long.html?height=none");
  await expect(lineOf(page, 3_000)).toHaveCount(1);
  await page.goto("/diff-viewer-long.html?lines=800");
  await expect(lineOf(page, 800)).toHaveCount(1);
});

test("a wrapped line stays in place while the ones above it are drawn", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html?wrap");
  await expect(lineOf(page, 0)).toBeVisible();
  await scrollBy(page, 40_000);
  for (let i = 0; i < 40; i++) {
    const { row, y } = await readTop(page);
    await scrollBy(page, -170);
    expect(Math.abs((await placeOf(page, row)) - y - 170)).toBeLessThan(1);
  }
});

test("a line stays in place when the diff gets narrower", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html?wrap");
  await expect(lineOf(page, 0)).toBeVisible();
  await scrollBy(page, 40_000);
  const { row, y } = await readTop(page);
  await page.setViewportSize({ width: 620, height: 800 });
  await nextFrames(page);
  await nextFrames(page);
  expect(Math.abs((await placeOf(page, row)) - y)).toBeLessThan(1);
});

for (const query of ["", "wrap&details", "split&block"]) {
  test(`F7 goes to a change that isn't in the page: ${query || "one column"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto(`/diff-viewer-long.html?${query}`);
    await expect(lineOf(page, 0)).toBeVisible();
    await boxOf(page).focus();
    await page.keyboard.press("Shift+F7");
    const last = boxOf(page).locator(".bx--code-line:focus");
    await expect(last).toContainText("Removed line 2996");
    expect(await isFocusInView(page)).toBe(true);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("F7");
      expect(await isFocusInView(page)).toBe(true);
    }
    await expect(last).toContainText("Removed line 596");
  });
}

for (const query of ["", "height=none"]) {
  test(`a step shows more than the first line of a change: ${query || "in the box"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto(`/diff-viewer-long.html?${query}`);
    await expect(lineOf(page, 0)).toBeVisible();
    // The first line of the change is the last one in view.
    await lineOf(page, 45).evaluate((line) =>
      line.scrollIntoView({ block: "end" }),
    );
    await nextFrames(page);
    await boxOf(page).evaluate((box) => box.focus({ preventScroll: true }));
    await page.keyboard.press("F7");
    await expect(lineOf(page, 45)).toBeFocused();
    const room = await lineOf(page, 45).evaluate((line) => {
      const box = line.closest(".bx--diff-viewer__scroller");
      const end = box?.getBoundingClientRect().bottom ?? 0;
      const { bottom } = line.getBoundingClientRect();
      return Math.min(end, window.innerHeight) - bottom;
    });
    expect(room).toBeGreaterThan(60);
  });
}

test("a fold that makes the diff long moves nothing in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html?short&wrap");
  await expect(lineOf(page, 90)).toHaveCount(1);
  const fold = boxOf(page).getByRole("button", { name: "7,969 unchanged" });
  await fold.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await nextFrames(page);
  const { row, y } = await readTop(page);
  await fold.click();
  await expect(boxOf(page).locator(".bx--code-line:focus")).toContainText(
    "const value151",
  );
  await nextFrames(page);
  expect(Math.abs((await placeOf(page, row)) - y)).toBeLessThan(1);
  expect(await countLines(page)).toBeLessThan(150);
});

test("a copy has the lines that aren't in the page", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html");
  await lineOf(page, 2).click({ position: { x: 200, y: 10 } });
  await scrollBy(page, 30_000);
  const { row } = await readTop(page);
  expect(await lineOf(page, 2).count()).toBe(1);
  await lineOf(page, row + 3).click({
    position: { x: 200, y: 10 },
    modifiers: ["Shift"],
  });
  const copied = await boxOf(page).evaluate(() => {
    let text = "";
    document.addEventListener(
      "copy",
      (event) => {
        text = event.clipboardData?.getData("text/plain") ?? "";
      },
      { once: true },
    );
    document.execCommand("copy");
    return text.split("\n");
  });
  expect(copied).toHaveLength(row + 3 - 2 + 1);
  const numbers = copied
    .slice(1, -1)
    .map((line) => Number(/value(\d+)|after (\d+)/.exec(line)?.[1] ?? -1));
  expect(numbers.slice(0, 3)).toEqual([3, 4, 5]);
  expect(new Set(numbers.filter((number) => number >= 0)).size).toBeGreaterThan(
    1_200,
  );
});

test("details stay in the page with what was typed", async ({ page }) => {
  await page.goto("/diff-viewer-long.html?details");
  const note = page.getByRole("textbox", { name: "Note 1" });
  await note.fill("Keep this");
  await scrollBy(page, 30_000);
  await expect(note).toBeFocused();
  await expect(note).toHaveValue("Keep this");
});

test("Tab goes to each fold", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/diff-viewer-long.html?lines=5000&context=20");
  await boxOf(page).focus();
  const numbers: number[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await isFocusInView(page)).toBe(true);
    numbers.push(
      // The number of the line below the fold.
      await boxOf(page).evaluate(() => {
        const group = document.activeElement?.closest(
          ".bx--diff-viewer__group",
        );
        const line = group?.querySelector(".bx--diff-viewer__fold ~ pre span");
        return Number(line?.getAttribute("data-gutter"));
      }),
    );
  }
  expect(numbers).toEqual(numbers.map((_, i) => 26 + 51 * i));
});
