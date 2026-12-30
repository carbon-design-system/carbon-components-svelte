import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const field = (page: Page) => page.getByTestId("editor");
const list = (page: Page) => page.getByRole("listbox", { name: "Suggestions" });
const detail = (page: Page) => page.locator(".bx--code-hint__detail");

const box = async (locator: ReturnType<typeof list>) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error("no box");
  return { ...rect, right: rect.x + rect.width, bottom: rect.y + rect.height };
};

const openMembers = async (page: Page) => {
  await page.goto("/code-hint.html");
  await page.getByRole("button", { name: "Go to pool" }).click();
  await page.keyboard.type(".");
  await expect(list(page)).toBeVisible();
};

const openTop = async (page: Page, before = "", width = "auto") => {
  await page.goto("/code-hint.html");
  await page
    .locator(".page")
    .evaluate((el: HTMLElement, value) => (el.style.width = value), width);
  await page.getByRole("button", { name: "Go to top" }).click();
  await page.keyboard.type(`${before}pool.`);
  await expect(page.getByRole("option")).toHaveCount(9);
};

test("the list stands below its line, at the start of the word", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await openTop(page);
  const line = await box(page.locator(".bx--code-editor__line--active"));
  const text = page.locator(
    ".bx--code-editor__line--active .bx--code-editor__text",
  );
  const before = await box(text);
  await page.keyboard.type("co");
  await expect(page.getByRole("option")).toHaveCount(5);
  const { x, y } = await box(list(page));
  expect(Math.abs(y - line.bottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(x - before.right)).toBeLessThanOrEqual(1);

  const side = await box(detail(page));
  expect(side.x).toBeGreaterThan(x);
  expect(Math.abs(side.y - y)).toBeLessThanOrEqual(1);
});

test("the list stays inside the editor, with the description below it at its end", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await openTop(page, " ".repeat(90), "1000px");
  const editor = await box(page.locator(".bx--code-editor"));
  await expect
    .poll(async () => (await box(list(page))).right)
    .toBeLessThanOrEqual(editor.right);
  const { bottom } = await box(list(page));
  const below = await box(detail(page));
  expect(below.y).toBeGreaterThanOrEqual(bottom - 1);
  expect(below.right).toBeLessThanOrEqual(editor.right);
});

test("the list stands above a line near the end of the editor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await openMembers(page);
  const line = await box(page.locator(".bx--code-editor__line--active"));
  const editor = await box(page.locator(".bx--code-editor"));
  await expect
    .poll(async () => (await box(list(page))).bottom)
    .toBeLessThanOrEqual(line.y + 1);
  expect((await box(list(page))).y).toBeGreaterThanOrEqual(editor.y);
});

test("the list stands above a line near the end of the window, and covers none of it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 520 });
  await openMembers(page);
  const line = await box(page.locator(".bx--code-editor__line--active"));
  // One row alone has room below, so the long list has to be placed first.
  await expect
    .poll(async () => (await box(list(page))).bottom)
    .toBeLessThanOrEqual(line.y + 1);
  await page.keyboard.type("connec");
  await expect(page.getByRole("option")).toHaveCount(1);
  expect((await box(list(page))).bottom).toBeLessThanOrEqual(line.y + 1);
  expect((await box(detail(page))).bottom).toBeLessThanOrEqual(line.y + 1);
});

test("a long description stays in the window, clear of the line", async ({
  page,
}) => {
  for (const height of [520, 260]) {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/code-hint.html");
    await page.getByRole("button", { name: "Go to pool" }).click();
    await page.keyboard.type(" re");
    await expect(page.getByRole("option")).toHaveCount(1);
    const line = await box(page.locator(".bx--code-editor__line--active"));
    const rect = await box(detail(page));
    expect(rect.y).toBeGreaterThanOrEqual(0);
    expect(rect.bottom).toBeLessThanOrEqual(height);
    expect(rect.bottom <= line.y + 1 || rect.y >= line.bottom - 1).toBe(true);
  }
});

test("the list and its description fit in a low window", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 300 });
  await openMembers(page);
  await expect
    .poll(async () => (await box(list(page))).y)
    .toBeGreaterThanOrEqual(0);
  const line = await box(page.locator(".bx--code-editor__line--active"));
  expect((await box(detail(page))).bottom).toBeLessThanOrEqual(line.y + 1);
});

test("the list stays in a narrow window, with the description below it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await openMembers(page);
  const { x, right, bottom } = await box(list(page));
  expect(x).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(390);
  const below = await box(detail(page));
  expect(below.y).toBeGreaterThanOrEqual(bottom - 1);
  expect(below.right).toBeLessThanOrEqual(390);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBe(clientWidth);
});

test("the active row stays in view, clear of its heading", async ({ page }) => {
  await openMembers(page);
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowDown");
  const active = page.locator(".bx--code-hint__option--active");
  await expect(active).toContainText("expiredCount");
  await expect
    .poll(async () => (await box(active)).bottom)
    .toBeLessThanOrEqual((await box(list(page))).bottom);
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowUp");
  await expect(active).toContainText("waitingCount");
  const heading = page.locator(".bx--code-hint__heading").last();
  await expect
    .poll(async () => (await box(active)).y - (await box(heading)).bottom)
    .toBeGreaterThanOrEqual(-1);
});

test("undo takes back what the list wrote @webkit", async ({ page }) => {
  await openMembers(page);
  await page.keyboard.type("qu");
  await page.keyboard.press("Tab");
  await expect(field(page)).toHaveValue(/\bpool\.query\(\)\n/);
  await expect(list(page)).toHaveCount(0);
  // Safari takes back the letters before it in the same step.
  for (let i = 0; i < 5; i++) await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue(/\n {2}pool\n/);
});

test("Escape closes the list and leaves the field as it was", async ({
  page,
}) => {
  await openMembers(page);
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  // The first Escape was the list's, so Tab still indents.
  await page.keyboard.press("Tab");
  await expect(field(page)).toBeFocused();
});
