import { expect, type Locator, type Page, test } from "./helpers/host";
import { nextFrames } from "./helpers/timers";

// A portalled icon or definition tooltip at the window's edge slides back
// inside it, and its caret still points at the trigger, 1rem or more from
// the corner of the box. One left in place (`portalTooltip` unset) that
// would run past the edge opens in the portal instead.
const TRIGGERS = {
  Button: ".bx--btn",
  TooltipIcon: ".bx--tooltip__trigger",
  TooltipDefinition: ".bx--tooltip__trigger",
  PasswordInput: ".bx--text-input--password__visibility__toggle",
} as const;

async function geometry(page: Page, trigger: Locator) {
  await trigger.focus();
  const tooltip = page.locator(".bx--tooltip-portal");
  await expect(tooltip).toBeVisible();
  // The tooltip slides a frame after the portal places it.
  await nextFrames(page);
  const [content, caret, anchor] = await Promise.all(
    [
      tooltip.locator(".bx--tooltip-portal__content"),
      tooltip.locator(".bx--tooltip-portal__caret"),
      trigger,
    ].map((locator) =>
      locator.evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right, center: (left + right) / 2 };
      }),
    ),
  );
  const [width, scrollWidth] = await page.evaluate(() => {
    const { clientWidth, scrollWidth } = document.documentElement;
    return [clientWidth, scrollWidth];
  });
  return { content, caret, anchor, width, scrollWidth };
}

// icon-tooltip-side-edge.test.ts runs the portalled Button, TooltipIcon and
// TooltipDefinition at every edge, so this file adds only what it lacks:
// PasswordInput's toggle, and the in-place tooltips that move to the portal.
const CASES = [
  ["portalled", "", ["PasswordInput"]],
  ["in-place", "inplace", Object.keys(TRIGGERS)],
] as const;

test("icon tooltips at the window's inline edges stay in the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 700 });
  for (const [mode, query, names] of CASES) {
    for (const dir of ["ltr", "rtl"] as const) {
      await page.goto(`/icon-tooltip-edge.html?${query}`);
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      await page.evaluate(() => document.fonts.ready);

      for (const name of names) {
        const selector = TRIGGERS[name as keyof typeof TRIGGERS];
        for (const edge of ["start", "end"]) {
          const label = `${mode} ${name} at the ${edge} edge (${dir})`;
          const trigger = page
            .getByTestId(`${name}-${edge}`)
            .locator(selector)
            .first();
          const g = await geometry(page, trigger);
          // The slide stops 1rem short of the caret, so a box can reach
          // past the edge by as much as that inset needs.
          const overLeft = Math.max(0, 16 - g.caret.center);
          const overRight = Math.max(0, g.caret.center + 16 - g.width);
          expect
            .soft(g.content.left, label)
            .toBeGreaterThanOrEqual(-overLeft - 0.5);
          expect
            .soft(g.content.right, label)
            .toBeLessThanOrEqual(g.width + overRight + 0.5);
          expect
            .soft(Math.abs(g.caret.center - g.anchor.center), label)
            .toBeLessThan(2);
          expect.soft(g.scrollWidth, `${label}: page width`).toBe(g.width);
          await trigger.blur();
          await expect(page.locator(".bx--tooltip-portal"), label).toHaveCount(
            0,
          );
        }
      }
    }
  }
});
