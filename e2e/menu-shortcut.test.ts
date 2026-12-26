import { contrastOf } from "plautus";
import { expect, test } from "./helpers/host";

for (const item of ["overflow-item", "context-item"]) {
  test(`keys of a hovered menu item are readable (${item})`, async ({
    page,
  }) => {
    await page.goto("/menu-shortcut.html");
    const option = page.getByTestId(item);
    await option.hover();
    for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
      await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
        for (const animation of document.getAnimations()) animation.finish();
      }, theme);
      expect
        .soft(
          await contrastOf(
            option.locator(".bx--kbd__platform--other .bx--kbd__key").first(),
          ),
          theme,
        )
        .toBeGreaterThanOrEqual(4.5);
    }
  });
}
