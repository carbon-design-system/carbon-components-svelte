import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** Where the code of a line starts, without its indent. */
const startOf = (page: Page, text: string) =>
  page.evaluate((text) => {
    for (const line of document.querySelectorAll(".bx--code-line")) {
      const word = Array.from(line.childNodes).find((node) =>
        node.textContent?.startsWith(text),
      );
      if (!word) continue;
      const range = document.createRange();
      range.selectNodeContents(word);
      return Math.round(range.getBoundingClientRect().left * 10) / 10;
    }
    return undefined;
  }, text);

test("the code of a conflict stands under the code above it", async ({
  page,
}) => {
  await page.goto("/merge-view.html");
  const outside = await startOf(page, "port");
  expect(outside).toBeGreaterThan(0);
  expect(await startOf(page, "timeout")).toBe(outside);

  await page.getByRole("button", { name: "Use Mei Tanaka" }).nth(0).click();
  expect(await startOf(page, "timeout")).toBe(outside);
});

test("a long name is cut beside the code", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/merge-view.html?long");
  const note = page.locator(".bx--merge-view__note").nth(0);
  await expect(note).toBeVisible();
  const line = page.locator(".bx--merge-view__marked .bx--code-line").nth(0);
  const row = await page.locator(".bx--code-line").nth(0).boundingBox();
  const name = await note.boundingBox();
  const code = await line.boundingBox();
  expect(name?.height).toBe(row?.height);
  expect(name?.width).toBeLessThanOrEqual((code?.width ?? 0) / 2);
});

test("the next conflict shows below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 360 });
  await page.goto("/merge-view.html");
  const next = page.getByRole("button", { name: "Next conflict" });
  const previous = page.getByRole("button", { name: "Previous conflict" });
  const header = page.locator(".bx--merge-view__header");
  const isBelowHeader = async (name: string) => {
    const conflict = page.getByRole("group", { name });
    await expect(conflict).toBeFocused();
    const top = (await conflict.boundingBox())?.y ?? 0;
    const bar = await header.boundingBox();
    expect(bar?.y).toBe(0);
    expect(top).toBeGreaterThanOrEqual(bar?.height ?? 0);
    expect(top).toBeLessThan(360);
  };

  await next.click();
  await next.click();
  await next.click();
  await previous.click();
  await isBelowHeader("Conflict 2 of 3");
  await previous.click();
  await isBelowHeader("Conflict 1 of 3");
});

test("the header of each file sticks in the place of the one before", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 360 });
  await page.goto("/merge-view.html?files");
  const last = page.getByRole("group", { name: "payment-search.yaml" });
  await last.getByRole("button", { name: "Next conflict" }).click();

  const header = last.locator(".bx--merge-view__header");
  await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
  const conflict = last.getByRole("group", { name: "Conflict 1 of 3" });
  await expect(conflict).toBeFocused();
  const bar = await header.boundingBox();
  const box = await conflict.boundingBox();
  expect(box?.y).toBeGreaterThanOrEqual(bar?.height ?? 0);
  expect(box?.y).toBeLessThan(360);
});

test("Shift+Tab goes to a button below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 240 });
  await page.goto("/merge-view.html");
  const diff = page.locator(".bx--merge-view");
  const buttons = diff.locator(".bx--diff-viewer__lines button");
  const last = (await buttons.count()) - 1;
  await buttons.nth(last).focus();
  for (let i = last - 1; i >= 0; i--) {
    // eslint-disable-next-line no-await-in-loop -- one press after the other
    await page.keyboard.press("Shift+Tab");
    // eslint-disable-next-line no-await-in-loop -- one press after the other
    await expect(buttons.nth(i)).toBeFocused();
    // eslint-disable-next-line no-await-in-loop -- one press after the other
    const gap = await buttons.nth(i).evaluate((button) => {
      const header = button
        .closest(".bx--diff-viewer")
        ?.querySelector(".bx--diff-viewer__header");
      return (
        button.getBoundingClientRect().top -
        (header?.getBoundingClientRect().bottom ?? 0)
      );
    });
    expect(gap).toBeGreaterThanOrEqual(0);
  }
});
