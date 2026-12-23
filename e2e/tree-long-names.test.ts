import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

// A node's name too long for its row ends in an ellipsis inside the tree,
// with the full name in a tooltip on hover; a short name has none.
// Virtualized rows have a fixed height, so a wrapped name would also spill
// out of its row.
test("a long node name ends in an ellipsis, in full on hover", async ({
  page,
}) => {
  await page.goto("/tree-long-names.html");
  for (const testId of ["tree", "tree-virtual"]) {
    await expectTruncatedNames(page, testId);
  }
});

async function expectTruncatedNames(page: Page, testId: string) {
  const tree = page.getByTestId(testId);
  const names = tree.locator(".bx--tree-node__label__text");
  await expect(names).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);

  const geometry = await names.evaluateAll((els) => {
    const edge =
      els[0].closest(".bx--tree")?.getBoundingClientRect().right ?? 0;
    return els.map((el) => ({
      right: el.getBoundingClientRect().right,
      edge,
      ellipsis: getComputedStyle(el).textOverflow,
      cut: el.scrollWidth > el.clientWidth,
    }));
  });
  for (const g of geometry) {
    // The same 16px that a row has at its start.
    expect(g.right, testId).toBeLessThanOrEqual(g.edge - 15.5);
    expect(g.ellipsis, testId).toBe("ellipsis");
  }
  expect(
    geometry.map((g) => g.cut),
    testId,
  ).toEqual([true, true, false]);

  const tooltip = page.locator(".bx--tooltip-portal__content");
  await names.nth(0).hover();
  await expect(tooltip).toHaveText(
    "Datenschutzgrundverordnungskonformitätsprüfung",
  );
  await names.nth(2).hover();
  await expect(tooltip).toHaveCount(0);
}

test("a long name keeps its start in the other direction's tree", async ({
  page,
}) => {
  await page.goto("/tree-long-names.html");
  const names = page
    .getByTestId("tree-rtl")
    .locator(".bx--tree-node__label__text");
  await expect(names).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);

  const shown = await names.evaluateAll((els) =>
    els.map((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node && !node.textContent?.trim()) node = walker.nextNode();
      if (!node?.textContent) throw new Error("no text");
      const start = node.textContent.search(/\S/);
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + 1);
      const letter = range.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return {
        cut: el.scrollWidth > el.clientWidth,
        start: letter.left >= box.left - 0.5 && letter.right <= box.right + 0.5,
      };
    }),
  );
  expect(shown).toEqual([
    { cut: true, start: true },
    { cut: true, start: true },
  ]);
});
