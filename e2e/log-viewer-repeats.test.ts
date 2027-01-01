import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { layoutSettled } from "./helpers/timers";

const logOf = (page: Page) => page.getByRole("log");
const line = (page: Page, number: number) =>
  page.getByRole("button", { name: new RegExp(`^Line ${number},`) });
const repeats = (page: Page, count: number) =>
  page.getByRole("button", { name: new RegExp(`^${count} times`) });
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const topOf = async (page: Page, number: number) => {
  await layoutSettled(logOf(page));
  return Math.round((await line(page, number).boundingBox())?.y ?? Number.NaN);
};

test("shows each of the equal lines, and one row again", async ({ page }) => {
  await page.goto("/log-viewer-repeats.html");
  const button = repeats(page, 12);
  await expect(button).toHaveAccessibleName("12 times, last at 09:47:03.801");
  await expect(line(page, 3)).toBeHidden();
  const top = await topOf(page, 2);

  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(line(page, 3)).toBeVisible();
  await expect(button).toBeFocused();
  expect(await topOf(page, 2)).toBe(top);

  await page.keyboard.press("Enter");
  await expect(line(page, 3)).toBeHidden();
  await expect(button).toBeFocused();
  expect(await topOf(page, 2)).toBe(top);
});

test("a row at the end counts up in place, and the log still follows", async ({
  page,
}) => {
  await page.goto("/log-viewer-repeats.html?live");
  await press(page, "Append equal");
  const button = repeats(page, 2).last();
  await expect(button).toHaveAccessibleName(/09:47:52.745$/);
  const text = page.getByText("posted batch=88214 entries=412");
  const box = await text.boundingBox();
  await press(page, "Append equal");
  await expect(repeats(page, 3).last()).toHaveAccessibleName(/53.182$/);
  expect(await text.boundingBox()).toEqual(box);

  await repeats(page, 3).last().click();
  await expect(line(page, 126)).toBeVisible();
  await repeats(page, 3).last().click();
  await expect(line(page, 126)).toBeHidden();
  for (let i = 0; i < 12; i++) {
    // eslint-disable-next-line no-await-in-loop -- one line after the other
    await press(page, i % 2 ? "Append equal" : "Append other");
  }
  await expect(line(page, 138)).toBeInViewport();
});

test("marks the first line of a closed row, and all with Shift", async ({
  page,
}) => {
  await page.goto("/log-viewer-repeats.html");
  const selection = page.getByTestId("selection");
  await line(page, 2).click();
  await expect(selection).toHaveText("2-2, 1");
  await line(page, 15).click({ modifiers: ["Shift"] });
  await expect(selection).toHaveText("2-16, 15");
  await line(page, 1).click({ modifiers: ["Shift"] });
  await expect(selection).toHaveText("1-13, 13");
  await expect(line(page, 3)).toBeHidden();
});

test("a link to a line that is in a closed row opens it", async ({ page }) => {
  await page.goto("/log-viewer-repeats.html?line=60");
  await expect(line(page, 60)).toBeInViewport();
  await page.goto("/log-viewer-repeats.html?line=2-14");
  await expect(line(page, 14)).toBeVisible();
  await expect(repeats(page, 12)).toHaveAttribute("aria-expanded", "false");
});

test("a closed row is one match, and the page can go into it", async ({
  page,
}) => {
  await page.goto("/log-viewer-repeats.html?search=ledger-db");
  const match = page.getByTestId("match");
  await expect(match).toHaveText("2 of 1");
  await press(page, "Go to 6");
  await expect(match).toHaveText("6 of 12");
  await expect(line(page, 6)).toBeVisible();
  await repeats(page, 12).click();
  await expect(match).toHaveText("2 of 1");
});

test("the numbers of equal lines are in the same tab stop as the lines", async ({
  page,
}) => {
  await page.goto("/log-viewer-repeats.html");
  await line(page, 1).focus();
  await page.keyboard.press("ArrowDown");
  await expect(line(page, 2)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(repeats(page, 12)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(line(page, 14)).toBeFocused();

  await page.goto("/log-viewer-repeats.html?plain");
  await logOf(page).focus();
  await page.keyboard.press("Tab");
  await expect(repeats(page, 12)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(repeats(page, 2)).toBeFocused();
});
