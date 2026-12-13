import { contrastRatio } from "plautus";
import { expect, test } from "./helpers/host";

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
    await page.evaluate(
      (t) => document.documentElement.setAttribute("theme", t),
      theme,
    );

    const colors = await page.evaluate((icons) => {
      type Rgba = [number, number, number, number];
      const parse = (color: string): Rgba => {
        const m = color.match(/rgba?\(([^)]+)\)/);
        const [r, g, b, a = 1] = (m?.[1] ?? "0, 0, 0, 0")
          .split(",")
          .map(Number.parseFloat);
        return [r, g, b, a];
      };
      const over = (top: Rgba, bottom: Rgba): Rgba => {
        const a = top[3] + bottom[3] * (1 - top[3]);
        const mix = (i: number) =>
          a === 0
            ? 0
            : (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a;
        return [mix(0), mix(1), mix(2), a];
      };
      // The color a viewer sees behind the icon: every translucent
      // background up to the first opaque one, composited.
      const backdrop = (el: Element): Rgba => {
        let color: Rgba = [0, 0, 0, 0];
        for (
          let node: Element | null = el;
          node && color[3] < 1;
          node = node.parentElement
        ) {
          color = over(color, parse(getComputedStyle(node).backgroundColor));
        }
        return color;
      };

      return Object.entries(icons).map(([id, selector]) => {
        const icon = document.querySelector(`[data-testid=${id}] ${selector}`);
        if (!icon) return { id, colors: null };
        const back = backdrop(icon);
        const front = over(parse(getComputedStyle(icon).fill), back);
        const rgb = ([r, g, b]: Rgba) => `rgb(${r}, ${g}, ${b})`;
        return { id, colors: [rgb(front), rgb(back)] as const };
      });
    }, ICONS);

    expect.soft(colors.length, theme).toBe(Object.keys(ICONS).length);
    for (const { id, colors: pair } of colors) {
      const ratio =
        pair && Math.round((contrastRatio(...pair) ?? 0) * 100) / 100;
      expect.soft(ratio, `${theme} ${id} icon rendered`).not.toBeNull();
      expect
        .soft(ratio ?? 0, `${theme} ${id} icon contrast`)
        .toBeGreaterThanOrEqual(3);
    }
  }
});
