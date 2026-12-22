import { expect, test } from "./helpers/host";

test("left and right tooltips point at their trigger's center", async ({
  page,
}) => {
  await page.goto("/tooltip-sides.html");
  const open = page.getByRole("button", { name: "Open all" });
  await expect(open).toBeVisible();
  // A tooltip is placed as it opens, so the label's font has to be in.
  await page.evaluate(() => document.fonts.ready);
  await open.click();
  await expect(page.locator(".bx--tooltip--shown")).toHaveCount(18);

  const offsets = await page.locator("[data-testid]").evaluateAll((nodes) =>
    nodes.map((node) => {
      const center = (selector: string) => {
        const box = node.querySelector(selector)?.getBoundingClientRect();
        if (!box) throw new Error(`no ${selector}`);
        return box.top + box.height / 2;
      };
      const trigger = center("[role=button]");
      return {
        id: (node as HTMLElement).dataset.testid ?? "",
        box: center(".bx--tooltip") - trigger,
        caret: center(".bx--tooltip__caret") - trigger,
      };
    }),
  );
  expect(offsets).toHaveLength(18);
  for (const { id, box, caret } of offsets) {
    if (id.includes("center")) expect.soft(box, id).toBeCloseTo(0, 0);
    expect.soft(Math.abs(caret), `${id} caret`).toBeLessThanOrEqual(1);
  }
});

test("a portalled tooltip and its caret center on the trigger", async ({
  page,
}) => {
  await page.goto("/tooltip-sides.html");
  for (const side of ["left", "right"]) {
    const icon = page.getByRole("button", { name: `Portalled ${side}` });
    await icon.focus();
    const tooltip = page.locator(`.portalled.bx--tooltip--${side}`);
    for (const part of [tooltip, tooltip.locator(".bx--tooltip__caret")]) {
      await expect
        .poll(async () => {
          const [a, b] = [await icon.boundingBox(), await part.boundingBox()];
          return a && b
            ? Math.abs(a.y + a.height / 2 - b.y - b.height / 2)
            : Number.NaN;
        })
        .toBeLessThanOrEqual(1);
    }
  }
});
