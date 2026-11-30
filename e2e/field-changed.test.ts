import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

// The changed marker is a `::before` triangle on the field box, which jsdom
// doesn't resolve, so read it in the browser.

const BOXES = {
  "text input": "[data-testid=text-input]",
  select: "[data-testid=select]",
  dropdown: "[data-testid=dropdown] .bx--list-box",
} as const;

/** The field box: the element that carries `bx--field--changed`. */
function box(control: string) {
  return control.endsWith(".bx--list-box")
    ? control
    : `:has(> ${control}).bx--field--changed`;
}

function mark(page: Page, selector: string) {
  return page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error(`no ${selector}`);
    const s = getComputedStyle(el, "::before");
    const fill = el.matches(".bx--list-box")
      ? el
      : (el.querySelector(".bx--text-input, .bx--select-input") ?? el);
    const field = getComputedStyle(fill);
    return {
      content: s.content,
      color: s.borderTopColor,
      size: [s.borderTopWidth, s.borderLeftWidth, s.borderRightWidth],
      inlineEnd: [s.borderLeftColor, s.borderRightColor],
      left: s.left,
      right: s.right,
      transition: s.transitionDuration,
      field: field.backgroundColor,
      tint: field.backgroundImage,
    };
  }, selector);
}

type Rgb = [number, number, number];

function parse(color: string): Rgb {
  const [r, g, b] = color.match(/[\d.]+/g)?.map(Number) ?? [];
  return [r, g, b];
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast of the mark against the field with the 8% tint over it. */
function contrast(markColor: string, field: string) {
  const fg = parse(markColor);
  const bg = parse(field).map((v, i) => v * 0.92 + fg[i] * 0.08) as Rgb;
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

test.describe("changed field marker", () => {
  for (const theme of ["white", "g100"]) {
    test(`marks the inline-start corner at 3:1 or more, ${theme}`, async ({
      page,
    }) => {
      await page.goto("/field-changed.html");
      // Fields fade their fill between themes, so wait for the fade to end.
      await page.evaluate(async (theme) => {
        document.documentElement.setAttribute("theme", theme);
        await Promise.all(document.getAnimations().map((a) => a.finished));
      }, theme);
      for (const [name, control] of Object.entries(BOXES)) {
        const style = await mark(page, box(control));
        expect.soft(style.content, name).toBe('""');
        expect.soft(style.size, name).toEqual(["8px", "0px", "8px"]);
        expect.soft(style.left, name).toBe("0px");
        expect.soft(style.tint, name).toContain("linear-gradient");
        expect
          .soft(contrast(style.color, style.field), name)
          .toBeGreaterThanOrEqual(3);
      }
      const unchanged = await page.evaluate(
        () =>
          getComputedStyle(
            document.querySelector(
              "[data-testid=text-input-unchanged]",
            ) as Element,
          ).backgroundImage,
      );
      expect(unchanged).toBe("none");
    });
  }

  test("moves the mark to the other corner in RTL", async ({ page }) => {
    await page.goto("/field-changed.html");
    await page.evaluate(() =>
      document.documentElement.setAttribute("dir", "rtl"),
    );
    const style = await mark(page, box(BOXES["text input"]));
    expect(style.right).toBe("0px");
    expect(style.size).toEqual(["8px", "8px", "0px"]);
  });

  test("keeps the mark in CanvasText in forced colors, from the first frame", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/field-changed.html");
    const canvasText = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    for (const [name, control] of Object.entries(BOXES)) {
      const style = await mark(page, box(control));
      expect.soft(style.color, name).toBe(canvasText);
      expect.soft(style.inlineEnd[1], name).toBe("rgba(0, 0, 0, 0)");
      expect.soft(style.transition, name).toBe("0s");
    }
  });
});
