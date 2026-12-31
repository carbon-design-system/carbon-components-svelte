import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { layoutSettled } from "./helpers/timers";

const logOf = (page: Page) => page.getByRole("log");
const field = (page: Page) => page.getByRole("textbox", { name: "Search" });
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const level = (page: Page) => page.getByRole("combobox", { name: "Level" });
const source = (page: Page) => page.getByRole("combobox", { name: "Source" });
const newLines = (page: Page) => page.getByRole("button", { name: "new" });
const position = (page: Page) => page.getByTestId("position");

const toEnd = (page: Page) =>
  logOf(page).evaluate((log) =>
    Math.round(log.scrollHeight - log.scrollTop - log.clientHeight),
  );

/** Where the current mark is in the log, and whether all of it is in view. */
const markOf = async (page: Page) => {
  await layoutSettled(logOf(page));
  return logOf(page).evaluate((log) => {
    const mark = log.querySelector(".bx--log-viewer__mark--current");
    if (!mark) return null;
    const box = log.getBoundingClientRect();
    const { top, bottom, left, right } = mark.getBoundingClientRect();
    const row = mark.closest(".bx--log-viewer__row");
    return {
      time: row?.querySelector(".bx--log-viewer__time")?.textContent ?? "",
      top: Math.round(top - box.top),
      inView:
        top >= box.top &&
        bottom <= box.bottom &&
        left >= box.left &&
        right <= box.right,
    };
  });
};

/** The first entry in view, by its time, and how far down it stands. */
const firstInView = async (page: Page) => {
  await layoutSettled(logOf(page));
  return logOf(page).evaluate((log) => {
    const start = log.getBoundingClientRect().top;
    for (const time of log.querySelectorAll(".bx--log-viewer__time")) {
      const top = Math.round(time.getBoundingClientRect().top - start);
      if (top >= 0) return { time: time.textContent ?? "", top };
    }
    throw new Error("no entry in view");
  });
};

test("a match in view doesn't scroll, and the log stops following @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-search.html");
  await expect.poll(() => toEnd(page)).toBe(0);
  await field(page).fill("CONNECTION");
  await expect(position(page)).toHaveText("50 of 50");
  const before = await markOf(page);
  expect(before?.inView).toBe(true);
  await expect.poll(() => toEnd(page)).toBe(0);

  await press(page, "Append");
  await press(page, "Roll");
  await expect(newLines(page)).toHaveText("10 new");
  expect(await markOf(page)).toEqual(before);

  await newLines(page).click();
  await expect.poll(() => toEnd(page)).toBe(0);
  await press(page, "Append");
  await layoutSettled(logOf(page));
  await expect.poll(() => toEnd(page)).toBe(0);
  await expect(position(page)).toHaveText("49 of 51");
});

test("steps through the matches and around at the ends @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-search.html?start");
  await field(page).fill("rebalanced");
  await expect(position(page)).toHaveText("1 of 50");
  await press(page, "Previous");
  await expect(position(page)).toHaveText("50 of 50");
  expect((await markOf(page))?.inView).toBe(true);
  await press(page, "Next");
  await expect(position(page)).toHaveText("1 of 50");
  expect((await markOf(page))?.inView).toBe(true);
  await expect(
    page.locator("[data-announcer] [role=status]").first(),
  ).toContainText("Warn, queue settlement.outgoing is 1,204");
});

test("each letter counts from the place where the search began", async ({
  page,
}) => {
  await page.goto("/log-viewer-search.html?start");
  await field(page).fill("p");
  await expect(position(page)).toHaveText(/^1 of/);
  await field(page).fill("pay_");
  const first = await markOf(page);
  await field(page).fill("p");
  await expect(position(page)).toHaveText(/^1 of/);
  expect((await markOf(page))?.time).not.toBe(first?.time);
});

test("a match far into a long line, or down a long trace, is in view @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-search.html?start&long=300");
  await field(page).fill("needle");
  await expect(position(page)).toHaveText("1 of 2");
  expect((await markOf(page))?.inView).toBe(true);
  await press(page, "Next");
  await expect(position(page)).toHaveText("2 of 2");
  expect((await markOf(page))?.inView).toBe(true);
});

test("a filter keeps what is read in its place @webkit", async ({ page }) => {
  await page.goto("/log-viewer-search.html");
  await expect.poll(() => toEnd(page)).toBe(0);
  await logOf(page).evaluate((log) => log.scrollBy(0, -3000));
  await expect(page.getByTestId("at-end")).toHaveText("false");

  // The current match stays, with everything around it gone and back.
  await field(page).fill("connection refused");
  await expect(position(page)).not.toHaveText(/^0/);
  const match = await markOf(page);
  await level(page).selectOption("error");
  expect(await markOf(page)).toEqual(match);
  await level(page).selectOption("debug");
  await source(page).selectOption("ledger-writer");
  await expect(logOf(page).getByText("payments-api")).toHaveCount(0);
  await press(page, "Append");
  expect(await markOf(page)).toEqual(match);
  await source(page).selectOption("");
  expect(await markOf(page)).toEqual(match);
  await page.getByRole("checkbox").check();
  expect(await markOf(page)).toEqual(match);
  await level(page).selectOption("debug");
  await page.getByRole("checkbox").uncheck();
  expect(await markOf(page)).toEqual(match);

  await field(page).fill("");
  const { time, top } = await firstInView(page);
  await level(page).selectOption("info");
  const after = await firstInView(page);
  expect(Math.abs(after.top - top)).toBeLessThan(2);
  expect(after.time >= time).toBe(true);
});

test("a filter goes on following, and counts only what shows @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer-search.html");
  await expect.poll(() => toEnd(page)).toBe(0);
  await level(page).selectOption("warn");
  await layoutSettled(logOf(page));
  await expect.poll(() => toEnd(page)).toBe(0);
  await press(page, "Append");
  await layoutSettled(logOf(page));
  await expect.poll(() => toEnd(page)).toBe(0);

  await logOf(page).evaluate((log) => log.scrollBy(0, -300));
  await expect(page.getByTestId("at-end")).toHaveText("false");
  await press(page, "Append");
  await press(page, "Append");
  await expect(newLines(page)).toHaveText("4 new");
});
