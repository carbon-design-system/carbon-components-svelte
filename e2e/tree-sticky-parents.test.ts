import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";

const sticky = (page: Page) => page.locator(".bx--tree-sticky__rows > div");
const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const scrollTo = (page: Page, top: number) =>
  page.locator("[role='tree']").evaluate((tree, top) => {
    tree.scrollTop = top;
  }, top);

// `click()` scrolls its target into view first, which moves the tree.
async function press(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not in view");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Px of the focused row that the parents at the top cover. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const focused = document.activeElement?.closest("[data-tree-row-id]");
    if (!focused) return Number.NaN;
    const top = focused.getBoundingClientRect().top;
    const tree = focused.closest("[role='tree']") as HTMLElement;
    const lines = document.querySelector(".bx--tree-sticky__rows");
    const edge =
      lines?.getBoundingClientRect().bottom ?? tree.getBoundingClientRect().top;
    // The rule under the last parent.
    return Math.max(0, edge - 1 - top);
  });

test("keeps three parents and counts the rest", async ({ page }) => {
  await page.goto("/tree-sticky-parents.html");
  await expect(sticky(page)).toHaveCount(0);

  // "canary" of accounts, five levels down.
  await scrollTo(page, 11 * 32);
  await expect(sticky(page)).toHaveText([
    "2 levels above",
    /accounts-worker/,
    /blue/,
    /canary/,
  ]);

  await press(page, sticky(page).nth(0));
  await expect(row(page, "frankfurt/accounts")).toBeFocused();
  expect(await covered(page)).toBe(0);
});

test("goes to a parent, and closes it from its caret", async ({ page }) => {
  await page.goto("/tree-sticky-parents.html");
  await scrollTo(page, 11 * 32);
  await press(page, sticky(page).filter({ hasText: "blue" }));
  const blue = row(page, "frankfurt/accounts/worker/blue");
  await expect(blue).toBeFocused();
  await expect(blue).toHaveAttribute("aria-expanded", "true");
  expect(await covered(page)).toBe(0);

  await scrollTo(page, 11 * 32);
  await press(
    page,
    sticky(page)
      .filter({ hasText: "accounts-worker" })
      .locator(".bx--tree-parent-node__toggle"),
  );
  const worker = row(page, "frankfurt/accounts/worker");
  await expect(worker).toBeFocused();
  await expect(worker).toHaveAttribute("aria-expanded", "false");
});

test("the parents never cover the row with focus", async ({ page }) => {
  await page.goto("/tree-sticky-parents.html");
  await row(page, "frankfurt").focus();
  await page.keyboard.press("End");
  await expect(
    row(page, "dublin/payments/worker/blue/canary/secrets.yaml"),
  ).toBeFocused();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(i % 7 === 6 ? "ArrowLeft" : "ArrowUp");
    expect(await covered(page), `press ${i}`).toBe(0);
  }
});

test("checks a parent from its checkbox without moving", async ({ page }) => {
  await page.goto("/tree-sticky-parents.html?checkbox");
  await scrollTo(page, 11 * 32);
  await press(
    page,
    sticky(page).filter({ hasText: "canary" }).locator(".bx--checkbox-label"),
  );
  await expect(
    row(page, "frankfurt/accounts/worker/blue/canary/config.yaml"),
  ).toHaveAttribute("aria-checked", "true");
  expect(
    await page.locator("[role='tree']").evaluate((tree) => tree.scrollTop),
  ).toBe(11 * 32);
});

test("hides the rows below it in a ghost tree", async ({ page }) => {
  await page.goto("/tree-sticky-parents.html?ghost");
  await scrollTo(page, 11 * 32);
  const fill = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(await fill("[data-tree-row-id]")).toBe("rgba(0, 0, 0, 0)");
  expect(await fill(".bx--tree-sticky__rows")).toBe("rgb(255, 255, 255)");
});
