import { contrastRatio } from "plautus";
import { expect, test } from "./helpers/host";
import { kbdColors } from "./helpers/kbd";

for (const menu of ["overflow", "context"]) {
  test(`soft keys are readable at rest and on the hover fill (${menu})`, async ({
    page,
  }) => {
    await page.goto("/menu-soft-shortcut.html");
    const row = (kind: string) =>
      page.locator(
        menu === "context"
          ? `[data-testid=context] [data-row=${kind}]`
          : `.bx--overflow-menu-options [data-row=${kind}]`,
      );
    for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
      await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
      }, theme);
      for (const kind of ["plain", "danger"]) {
        for (const state of ["at rest", "on hover"]) {
          if (state === "at rest") await page.mouse.move(0, 0);
          else await row(kind).hover();
          const { fill, surface, text } = await kbdColors(row(kind));
          const name = `${theme} ${kind} ${state}`;
          expect.soft(surface, `${name} background`).not.toBe(fill);
          expect
            .soft(contrastRatio(text, surface), `${name} contrast`)
            .toBeGreaterThanOrEqual(4.5);
        }
      }
      // A disabled row doesn't change on hover, and neither do its keys.
      await page.mouse.move(0, 0);
      const atRest = await kbdColors(row("disabled"));
      await row("disabled").hover({ force: true });
      expect
        .soft(await kbdColors(row("disabled")), `${theme} disabled`)
        .toEqual(atRest);
    }
  });
}
