import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const DEEP = "settlement-worker-7f9c5d-x2x9q";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const tooltip = (page: Page) => page.locator(".bx--tooltip-portal__content");

async function focusDeepRow(page: Page) {
  await row(page, "settlement").focus();
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "pod-1")).toBeFocused();
}

for (const mode of ["recursive", "virtual"]) {
  test(`shows the full name of the row with focus beside the tree (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-root-id.html?mode=${mode}`);
    await focusDeepRow(page);
    await expect(tooltip(page)).toHaveText(DEEP);

    const tree = await page.locator("[role='tree']").boundingBox();
    const box = await tooltip(page).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual((tree?.x ?? 0) + (tree?.width ?? 0));

    await page.keyboard.press("Escape");
    await expect(tooltip(page)).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    await expect(tooltip(page)).toHaveText("settlement-worker-7f9c5d-k8r4m");
    // "ledger-reconciliation" is cut off as well; "us-east" fits.
    await page.keyboard.press("End");
    await expect(tooltip(page)).toHaveCount(0);
  });
}

test("puts the name on the tree's other side from right to left", async ({
  page,
}) => {
  await page.goto("/tree-root-id.html?rtl");
  await page.locator("main").evaluate((main) => {
    main.style.position = "absolute";
    main.style.right = "0";
  });
  await focusDeepRow(page);
  await expect(tooltip(page)).toHaveText(DEEP);
  const tree = await page.locator("[role='tree']").boundingBox();
  const box = await tooltip(page).boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(tree?.x ?? 0);
});

test("puts the name above the row on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/tree-root-id.html");
  await focusDeepRow(page);
  await expect(tooltip(page)).toHaveText(DEEP);
  const name = await row(page, "pod-1")
    .locator(".bx--tree-node__label__text")
    .boundingBox();
  const box = await tooltip(page).boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(name?.y ?? 0);
});

for (const mode of ["recursive", "virtual"]) {
  test(`shows a branch on its own and goes back (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-root-id.html?mode=${mode}`);
    const rows = page.locator("[role='treeitem']");
    await expect(rows).toHaveCount(8);

    await page.getByRole("button", { name: "Show only this branch" }).click();
    await expect(rows).toHaveCount(3);
    await expect(row(page, "settlement")).toBeFocused();

    await page.getByRole("link", { name: "All" }).click();
    await expect(rows).toHaveCount(8);
    await expect(row(page, "settlement")).toBeFocused();
  });
}
