import { expect, type Locator, type Page, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const scroller = (feed: Locator) =>
  feed.locator(".bx--activity-feed__scroller");

const scrollTo = (feed: Locator, top: number) =>
  scroller(feed).evaluate((element, to) => {
    element.scrollTop = to;
  }, top);

/** How far the text is below the top of the list. */
const topOf = async (feed: Locator, text: string) => {
  const list = await scroller(feed).boundingBox();
  const entry = await feed.getByText(text, { exact: true }).boundingBox();
  return Math.round((entry?.y ?? Number.NaN) - (list?.y ?? Number.NaN));
};

const leftBelow = (feed: Locator) =>
  scroller(feed).evaluate((element) =>
    Math.round(element.scrollHeight - element.scrollTop - element.clientHeight),
  );

const addTwo = (page: Page) =>
  page.getByRole("button", { name: "Add two" }).click();

const nextFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/activity-feed.html");
  await expect(page.getByText("Nothing yet")).toBeVisible();

  await parity(page).toHold("axe", { include: "#app" });
});

test("opens at what is new, and at the end when nothing is @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");

  // Safari scrolls by whole pixels.
  await expect
    .poll(async () =>
      Math.abs((await topOf(page.getByTestId("new"), "New")) - 16),
    )
    .toBeLessThanOrEqual(1);
  await expect.poll(() => leftBelow(page.getByTestId("live"))).toBe(0);
});

test("fills the space it has, with the field at the bottom @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");
  const pane = page.getByTestId("empty");
  const field = pane.getByRole("textbox", { name: "Comment" });
  await expect(field).toBeVisible();
  const left = async () => {
    const outer = await pane.boundingBox();
    const inner = await field.boundingBox();
    if (!outer || !inner) throw new Error("not shown");
    return outer.y + outer.height - inner.y - inner.height;
  };
  // The border of the pane.
  expect(await left()).toBe(1);

  // Below something else in a column.
  await pane.evaluate((element: HTMLElement) => {
    element.style.display = "flex";
    element.style.flexDirection = "column";
    element.prepend("Job 418");
  });
  expect(await left()).toBe(1);

  await pane.evaluate((element: HTMLElement) => {
    element.style.blockSize = "auto";
    element.style.alignSelf = "start";
  });
  expect(await left()).toBe(1);
  expect((await pane.boundingBox())?.height).toBeLessThan(200);
});

test("goes to what is new, or stays in place, in a tab that opens @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html?hidden");
  const feed = page.getByTestId("live");
  const setDisplay = async (value: string) => {
    await page.locator(".cases").evaluate((element, display) => {
      (element as HTMLElement).style.display = display;
    }, value);
    await nextFrames(page);
  };
  await setDisplay("grid");
  await expect
    .poll(async () =>
      Math.abs((await topOf(page.getByTestId("new"), "New")) - 16),
    )
    .toBeLessThanOrEqual(1);

  await scrollTo(feed, 60);
  await addTwo(page);
  await expect(feed.getByRole("button", { name: "2 new" })).toBeVisible();
  const text = "The driver says it pulls to the left when he brakes.";
  const top = await topOf(feed, text);
  await setDisplay("none");
  await addTwo(page);
  await setDisplay("grid");

  await expect(feed.getByRole("button", { name: "4 new" })).toBeVisible();
  await expect
    .poll(async () => Math.abs((await topOf(feed, text)) - top))
    .toBeLessThanOrEqual(1);
});

test("stays at what is new when the space changes @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");
  const feed = page.getByTestId("new");
  const setHeight = (value: string) =>
    feed.evaluate((element, height) => {
      element.style.blockSize = height;
    }, value);

  // Everything fits, so the list is at its end too.
  await setHeight("60rem");
  await nextFrames(page);
  expect(await leftBelow(feed)).toBe(0);
  await setHeight("26rem");

  await expect
    .poll(async () => Math.abs((await topOf(feed, "New")) - 16))
    .toBeLessThanOrEqual(1);
});

test("holds still while the user reads, and goes to what came in @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");
  const feed = page.getByTestId("live");
  await scrollTo(feed, 60);
  await expect(feed.getByRole("button", { name: "2 new" })).toHaveCount(0);
  const text = "The driver says it pulls to the left when he brakes.";
  const top = await topOf(feed, text);

  await addTwo(page);
  const jump = feed.getByRole("button", { name: "2 new" });
  await expect(jump).toBeVisible();
  expect(await topOf(feed, text)).toBe(top);

  await jump.click();
  await expect(jump).toHaveCount(0);
  await expect(scroller(feed)).toBeFocused();
  await expect(feed.getByText("New", { exact: true })).toBeInViewport();

  // At the end again, so the list follows.
  await addTwo(page);
  await expect.poll(() => leftBelow(feed)).toBe(0);
  await expect(feed.getByRole("button", { name: "2 new" })).toHaveCount(0);
});

test("keeps the place when earlier entries come in above @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");
  const feed = page.getByTestId("live");
  await scrollTo(feed, 0);
  const text = "The driver says it pulls to the left when he brakes.";
  const top = await topOf(feed, text);

  await feed.getByRole("button", { name: "Show 14 earlier" }).focus();
  await page.keyboard.press("Enter");

  await expect(feed.getByText("measured part 14")).toHaveCount(1);
  // The button above it went away.
  expect(Math.abs((await topOf(feed, text)) - top)).toBeLessThanOrEqual(1);
  await expect(scroller(feed)).toBeFocused();
});

test("keeps the comment in place when the events go @webkit", async ({
  page,
}) => {
  await page.goto("/activity-feed.html");
  const feed = page.getByTestId("live");
  await scrollTo(feed, 80);
  const text = "The driver says it pulls to the left when he brakes.";
  const top = await topOf(feed, text);

  await feed.getByText("Only comments").click();
  await expect(feed.getByText("booked the inspection")).toHaveCount(0);
  await feed.getByText("Only comments").click();

  expect(Math.abs((await topOf(feed, text)) - top)).toBeLessThanOrEqual(1);
});

test("shows the end to somebody who writes there @webkit", async ({ page }) => {
  await page.goto("/activity-feed.html");
  const feed = page.getByTestId("live");
  const field = feed.getByRole("textbox", { name: "Comment" });
  await field.click();
  await page.keyboard.type("It can go.");
  await expect(feed.getByRole("button", { name: "Send" })).toBeVisible();
  await expect.poll(() => leftBelow(feed)).toBe(0);

  await scrollTo(feed, 0);
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(feed.getByText("It can go.")).toBeInViewport();
  await expect.poll(() => leftBelow(feed)).toBe(0);
  await expect(field).toBeFocused();
});
