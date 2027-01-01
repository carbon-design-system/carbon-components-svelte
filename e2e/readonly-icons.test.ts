import { contrastOf } from "plautus";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

/**
 * A read-only field is still in use, so the icon that says what kind of
 * field it is (a chevron, a calendar) keeps the 3:1 contrast WCAG 1.4.11
 * asks of icons, in every theme. The disabled icon color is about 1.7:1 on
 * the light themes and 2:1 on the dark ones.
 */
const THEMES = ["white", "g10", "g90", "g100"];

const ICONS: Record<string, string> = {
  "readonly-select": ".bx--select__arrow",
  "readonly-time-picker": ".bx--time-picker__select .bx--select__arrow",
  "readonly-dropdown": ".bx--list-box__menu-icon svg",
  "readonly-combo-box": ".bx--list-box__menu-icon svg",
  "readonly-multi-select": ".bx--list-box__menu-icon svg",
  "readonly-date-picker": ".bx--date-picker__icon",
};

test("read-only field icons contrast with the field in every theme", async ({
  page,
}) => {
  await page.goto("/readonly-icons.html");

  for (const theme of THEMES) {
    await setTheme(page, theme);

    for (const [id, selector] of Object.entries(ICONS)) {
      const icon = page.locator(`[data-testid=${id}] ${selector}`).first();
      await expect.soft(icon, `${theme} ${id} icon rendered`).toBeAttached();
      if (!(await icon.count())) continue;
      // The fill a viewer sees over every translucent layer behind it.
      const ratio = await contrastOf(icon, { property: "fill" });
      expect
        .soft(
          Math.round((ratio ?? 0) * 100) / 100,
          `${theme} ${id} icon contrast`,
        )
        .toBeGreaterThanOrEqual(3);
    }
  }
});

// A clear button that does nothing has to look it.
for (const forcedColors of ["none", "active"] as const) {
  test(`read-only Dropdown and MultiSelect gray their clear button as ComboBox does, forced colors ${forcedColors}`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      forcedColors === "active" && browserName === "webkit",
      "WebKit does not force colors",
    );
    await page.emulateMedia({ forcedColors });
    await page.goto("/readonly-icons.html");
    const look = (id: string) =>
      page
        .getByTestId(id)
        .locator(".bx--list-box__selection")
        .evaluate((button) => ({
          cursor: getComputedStyle(button).cursor,
          fill: getComputedStyle(button.querySelector("svg") ?? button).fill,
        }));
    const gray = await look("readonly-combo-box");
    expect(await look("readonly-dropdown")).toEqual(gray);
    expect(await look("readonly-multi-select-filterable")).toEqual(gray);
  });
}
