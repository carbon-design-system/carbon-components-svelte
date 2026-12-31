import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { layoutSettled } from "./helpers/timers";

const logOf = (page: Page) => page.getByRole("log");
const line = (page: Page, number: number) =>
  page.getByRole("button", { name: new RegExp(`^Line ${number},`) });
const selection = (page: Page) => page.getByTestId("selection");
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const details = (page: Page) => page.getByRole("group", { name: /^Line/ });

/** How far the first line of an entry is below the top of the log. */
const topOf = async (page: Page, number: number) => {
  await layoutSettled(logOf(page));
  const box = await line(page, number).boundingBox();
  const log = await logOf(page).boundingBox();
  return Math.round((box?.y ?? Number.NaN) - (log?.y ?? Number.NaN));
};

const focused = (page: Page) =>
  page.evaluate(
    () =>
      document.activeElement?.getAttribute("aria-label") ??
      document.activeElement?.tagName,
  );

test("marks an entry, and a range from the one pressed first @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?start");
  await line(page, 7).click();
  await expect(selection(page)).toHaveText("7-7, 1");
  await line(page, 2).click({ modifiers: ["Shift"] });
  await expect(selection(page)).toHaveText("2-7, 6");
  await line(page, 9).click({ modifiers: ["Shift"] });
  await expect(selection(page)).toHaveText("7-9, 3");
  expect(await page.evaluate(() => getSelection()?.isCollapsed)).toBe(true);
  await line(page, 8).click();
  await expect(selection(page)).toHaveText("none, 0");
});

test("goes to the lines of a link, and stays there as more arrive @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?line=212-208");
  await expect(line(page, 208)).toBeInViewport();
  const top = await topOf(page, 208);
  expect(top).toBeGreaterThan(40);
  await press(page, "Append");
  await press(page, "Trim");
  expect(await topOf(page, 208)).toBe(top);
  await expect(selection(page)).toHaveText("212-208, 5");
});

test("goes to a line that arrives later, and only once @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?late&line=203");
  await expect(selection(page)).toHaveText("203-203, 0");
  await press(page, "Load");
  await expect(line(page, 203)).toBeInViewport();
  await logOf(page).evaluate((log) => {
    log.scrollTop = 0;
  });
  await press(page, "Append");
  await expect(line(page, 1)).toBeInViewport();
});

test("the numbers are one tab stop with arrow keys", async ({ page }) => {
  await page.goto("/log-viewer-selection.html?line=203");
  await expect(line(page, 203)).toBeInViewport();
  await layoutSettled(logOf(page));
  await logOf(page).focus();
  await page.keyboard.press("Tab");
  await expect(line(page, 203)).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("PageDown");
  await expect(line(page, 215)).toBeFocused();
  await expect(line(page, 215)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(selection(page)).toHaveText("215-215, 1");
  await page.keyboard.press("ArrowUp");
  await expect(line(page, 214)).toBeFocused();
  await page.keyboard.press("Shift+Enter");
  await expect(selection(page)).toHaveText("214-215, 2");
  await page.keyboard.press("End");
  await expect(line(page, 400)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(line(page, 1)).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(selection(page)).toHaveText("none, 0");
  await expect(page.getByTestId("escapes")).toHaveText("0");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("escapes")).toHaveText("1");
});

test("moving with the arrow keys stops following", async ({ page }) => {
  await page.goto("/log-viewer-selection.html");
  await expect(line(page, 400)).toBeInViewport();
  await line(page, 400).focus();
  await page.keyboard.press("ArrowUp");
  await expect(line(page, 399)).toBeFocused();
  const top = await topOf(page, 399);
  await press(page, "Append");
  expect(await topOf(page, 399)).toBe(top);
});

for (const where of ["number", "details"]) {
  test(`the focus goes to the log when its ${where} leaves the page @webkit`, async ({
    page,
  }) => {
    await page.goto("/log-viewer-selection.html?details&line=203");
    await expect(details(page)).toBeInViewport();
    if (where === "number") await line(page, 203).focus();
    else await page.getByRole("link").focus();
    await logOf(page).evaluate((log) => {
      log.scrollTop = 0;
    });
    await expect(logOf(page)).toBeFocused();
    await expect(line(page, 1)).toBeInViewport();
  });
}

test("a scroll after the focus went away doesn't take it", async ({ page }) => {
  await page.goto("/log-viewer-selection.html?start");
  await line(page, 3).click();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await logOf(page).evaluate((log) => {
    log.scrollTop = 5000;
  });
  await expect(line(page, 3)).toHaveCount(0);
  expect(await focused(page)).toBe("BODY");
});

test("an entry opens in view, and closing goes back to it @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?details&start");
  await line(page, 12).click();
  await expect(line(page, 12)).toHaveAttribute("aria-expanded", "true");
  await expect(details(page)).toBeInViewport({ ratio: 1 });
  await layoutSettled(logOf(page));
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(details(page)).toHaveCount(0);
  await expect(line(page, 12)).toBeFocused();

  await page.keyboard.press("Enter");
  await line(page, 14).click({ modifiers: ["Shift"] });
  await expect(selection(page)).toHaveText("12-14, 3");
  expect(new URL(page.url()).searchParams.get("line")).toBe("12-14");
  await expect(details(page)).toHaveCount(0);
});

test("a filter keeps the open entry in its place @webkit", async ({ page }) => {
  await page.goto("/log-viewer-selection.html?details&line=205");
  await expect(details(page)).toBeInViewport();
  const top = await topOf(page, 205);
  await press(page, "Errors");
  await expect(line(page, 204)).toHaveCount(0);
  expect(Math.abs((await topOf(page, 205)) - top)).toBeLessThan(2);
});

test("a filter in the details gives the focus to the entry @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?details&line=205");
  await expect(details(page)).toBeInViewport();
  await page.getByRole("button", { name: "Only errors" }).focus();
  await page.keyboard.press("Enter");
  await expect(line(page, 204)).toHaveCount(0);
  await expect(line(page, 205)).toBeFocused();
});

test("copies the marked entries, or else the selected text", async ({
  page,
}) => {
  await page.goto("/log-viewer-selection.html?start");
  await page.evaluate(() => {
    window.addEventListener("copy", (event) => {
      document.body.dataset.copied = event.defaultPrevented
        ? (event.clipboardData?.getData("text/plain") ?? "")
        : `text: ${getSelection()?.toString()}`;
    });
  });
  const copy = async () => {
    await page.keyboard.press("ControlOrMeta+c");
    return page.evaluate(() => document.body.dataset.copied);
  };
  await line(page, 2).click();
  await line(page, 3).click({ modifiers: ["Shift"] });
  expect(await copy()).toBe(
    "posted batch=88213 entries=412\npool size=20 idle=3 waiting=0",
  );
  await expect(page.getByText("2 entries copied")).toBeAttached();

  await logOf(page).evaluate((log) => {
    const row = log.querySelector(".bx--log-viewer__row");
    if (row) getSelection()?.selectAllChildren(row);
  });
  expect(await copy()).toMatch(
    /^text: 1\s+10:46:58\.120\s+Info\s+payments-api\s+POST/,
  );

  await line(page, 4).click({ modifiers: ["Shift"] });
  expect(await copy()).toMatch(/^posted batch=88213/);
});

test("on a phone a tap on the first line marks, and selecting text doesn't @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/log-viewer-selection.html?start");
  await page.getByText("posted batch=88213").first().click();
  await expect(selection(page)).toHaveText("2-2, 1");
  await page.getByText("posted batch=88213").first().dblclick();
  await expect(selection(page)).toHaveText("none, 0");
  await expect(page.locator(".bx--log-viewer__number").first()).toBeHidden();
  await expect(line(page, 1)).toBeVisible();
});

test("on a wide log a press on the text doesn't mark", async ({ page }) => {
  await page.goto("/log-viewer-selection.html?start");
  await page.getByText("posted batch=88213").first().click();
  await line(page, 3).click();
  await expect(selection(page)).toHaveText("3-3, 1");
});

test.describe("an open entry", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/log-viewer-selection.html?details&line=205");
    await expect(details(page)).toBeInViewport();
  });

  testAxeInThemes();
});

test.describe("a range", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/log-viewer-selection.html?line=203-207");
    await expect(line(page, 203)).toBeInViewport();
  });

  testAxeInThemes();
});
