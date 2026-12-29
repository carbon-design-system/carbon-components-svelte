import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { layoutSettled } from "./helpers/timers";

const logOf = (page: Page) => page.getByTestId("log").getByRole("log");
const append = (page: Page) =>
  page.getByRole("button", { name: "Append" }).click();
const newLines = (page: Page) => page.getByRole("button", { name: "new" });

const toEnd = (page: Page) =>
  logOf(page).evaluate((log) =>
    Math.round(log.scrollHeight - log.scrollTop - log.clientHeight),
  );

const PARTS = ["time", "level", "source", "text"];

/** Where each part of a row starts, for every row on screen that has it. */
const starts = (page: Page, part: string) =>
  logOf(page).evaluate(
    (log, part) => [
      ...new Set(
        [...log.querySelectorAll(`.bx--log-viewer__${part}`)].map((el) =>
          Math.round(el.getBoundingClientRect().left),
        ),
      ),
    ],
    part,
  );

for (const [mode, open] of [
  ["cut", (page: Page) => page.goto("/log-viewer.html")],
  ["wrapped", (page: Page) => page.goto("/log-viewer.html?wrap")],
] as const) {
  test(`starts at the newest line and follows it, ${mode} @webkit`, async ({
    page,
  }) => {
    await open(page);
    await expect.poll(() => toEnd(page)).toBe(0);
    for (let i = 0; i < 3; i++) await append(page);
    await page.getByRole("button", { name: "Roll" }).click();
    await layoutSettled(logOf(page));
    await expect.poll(() => toEnd(page)).toBe(0);
    await expect(newLines(page)).toHaveCount(0);
  });

  test(`counts what comes while the reader is further up, ${mode} @webkit`, async ({
    page,
  }) => {
    await open(page);
    await expect.poll(() => toEnd(page)).toBe(0);
    await logOf(page).evaluate((log) => log.scrollBy(0, -300));
    await expect(page.getByTestId("at-end")).toHaveText("false");
    await expect(newLines(page)).toHaveCount(0);

    await append(page);
    await page.getByRole("button", { name: "Roll" }).click();
    await expect(newLines(page)).toHaveText("10 new");
    await newLines(page).click();
    await expect(logOf(page)).toBeFocused();
    await expect(newLines(page)).toHaveCount(0);
    await expect.poll(() => toEnd(page)).toBe(0);
  });
}

/** The first entry in view, by its time, and how far down it stands. */
const firstInView = (page: Page) =>
  logOf(page).evaluate((log) => {
    const start = log.getBoundingClientRect().top;
    for (const time of log.querySelectorAll(".bx--log-viewer__time")) {
      const top = time.getBoundingClientRect().top - start;
      if (top >= 0) return { time: time.textContent ?? "", top };
    }
    throw new Error("no entry in view");
  });

const topOf = (page: Page, time: string) =>
  logOf(page).evaluate((log, time) => {
    const entry = [...log.querySelectorAll(".bx--log-viewer__time")].find(
      (el) => el.textContent === time,
    );
    if (!entry) return Number.NaN;
    return entry.getBoundingClientRect().top - log.getBoundingClientRect().top;
  }, time);

test("lines stay put on the way up from the end, with wrapped lines @webkit", async ({
  page,
}) => {
  await page.goto("/log-viewer.html?wrap&count=2000");
  await expect.poll(() => toEnd(page)).toBe(0);
  await layoutSettled(logOf(page));
  for (let step = 0; step < 15; step++) {
    const { time, top } = await firstInView(page);
    await logOf(page).evaluate((log) => {
      log.scrollTop -= 30;
    });
    await layoutSettled(logOf(page));
    await expect
      .poll(async () => Math.abs((await topOf(page, time)) - top - 30), {
        message: `step ${step}, ${time}`,
      })
      .toBeLessThanOrEqual(1);
  }
});

for (const [name, width, query] of [
  ["wrapped lines", 800, "wrap&count=2000"],
  ["a phone", 390, "count=2000"],
] as const) {
  test(`what is read near the end stays in place when the log is trimmed, with ${name} @webkit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto(`/log-viewer.html?${query}`);
    await expect.poll(() => toEnd(page)).toBe(0);
    await logOf(page).evaluate((log) => log.scrollBy(0, -200));
    await expect(page.getByTestId("at-end")).toHaveText("false");
    await layoutSettled(logOf(page));
    const { time, top } = await firstInView(page);

    await page.getByRole("button", { name: "Trim" }).click();
    await expect(newLines(page)).toHaveText("5 new");
    await layoutSettled(logOf(page));
    await expect
      .poll(async () => Math.abs((await topOf(page, time)) - top))
      .toBeLessThanOrEqual(1);
  });
}

test("the columns line up in every line, and no line is wider than the log", async ({
  page,
}) => {
  await page.goto("/log-viewer.html?start");
  await expect(logOf(page)).toBeVisible();
  for (const part of PARTS) expect(await starts(page, part)).toHaveLength(1);
  expect(
    await logOf(page).evaluate((log) => log.scrollWidth - log.clientWidth),
  ).toBe(0);
});

test("lines of a trace line up under the text in a page from right to left", async ({
  page,
}) => {
  await page.goto("/log-viewer.html?start");
  await page.evaluate(() => {
    document.dir = "rtl";
  });
  await expect(logOf(page)).toBeVisible();
  expect(await starts(page, "text")).toHaveLength(1);
});

test("a selection copies as lines of text", async ({ page }) => {
  await page.goto("/log-viewer.html?start");
  await expect(logOf(page)).toBeVisible();
  const copied = await logOf(page).evaluate((log) => {
    const rows = log.querySelectorAll(".bx--log-viewer__row");
    const selection = getSelection();
    selection?.setBaseAndExtent(rows[3], 0, rows[6], rows[6].childNodes.length);
    return selection?.toString().split("\n");
  });
  expect(copied).toEqual([
    "09:46:59.431 Warn ledger-writer pool size=20 idle=0 waiting=14",
    "09:46:59.868 Error ledger-writer could not post batch=88214: connection refused by ledger-db-2.internal:5432",
    "Error: connect ECONNREFUSED 10.40.2.17:5432",
    "    at TCPConnectWrap.afterConnect (node:net:1606:16)",
  ]);
});

for (const [name, width] of [
  ["a wide log", 1000],
  ["a phone", 320],
] as const) {
  test(`the end of a long source shows on ${name}, and all of it copies`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto("/log-viewer.html?start");
    const source = logOf(page).getByTitle("settlement-router-canary").first();
    await expect(source).toHaveText("settlement-router-canary");
    const cut = await source.evaluate((el) => {
      const [start, end] = el.children;
      getSelection()?.selectAllChildren(el);
      return {
        isCut: start.scrollWidth > start.clientWidth,
        over:
          end.getBoundingClientRect().right - el.getBoundingClientRect().right,
        copied: getSelection()?.toString(),
      };
    });
    expect(cut.isCut).toBe(true);
    expect(cut.over).toBeLessThan(0.1);
    expect(cut.copied).toBe("settlement-router-canary");
  });
}

test("on a phone the text wraps below the time and the level", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/log-viewer.html?start");
  await expect(logOf(page)).toBeVisible();
  const row = logOf(page).locator(".bx--log-viewer__row--error").first();
  const box = async (part: string) => {
    const rect = await row.locator(`.bx--log-viewer__${part}`).boundingBox();
    if (!rect) throw new Error(`no ${part}`);
    return rect;
  };
  const [time, level, text] = [
    await box("time"),
    await box("level"),
    await box("text"),
  ];
  expect(level.y).toBe(time.y);
  expect((await box("source")).y).toBe(time.y);
  expect(text.y).toBeGreaterThanOrEqual(time.y + time.height);
  expect(text.x).toBe(time.x);
  expect(text.height).toBeGreaterThan(20);
});

test("the ring shows for the keyboard and isn't covered by the lines", async ({
  page,
}) => {
  await page.goto("/log-viewer.html?start");
  const ring = page.getByTestId("log").locator(".bx--log-viewer__focus");
  await expect(ring).toHaveCSS("outline-style", "none");
  await page.getByRole("button", { name: "Trim" }).focus();
  await page.keyboard.press("Tab");
  await expect(logOf(page)).toBeFocused();
  await expect(ring).toHaveCSS("outline-style", "solid");
});

test("errors and warnings keep apart in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/log-viewer.html?start");
  const edge = (level: string) =>
    logOf(page).locator(`.bx--log-viewer__row--${level}`).first();
  await expect(edge("error")).toHaveCSS("border-left-style", "solid");
  await expect(edge("warn")).toHaveCSS("border-left-style", "double");
});
