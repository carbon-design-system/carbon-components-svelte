import type { Locator, Page } from "statius/test";

export const setTheme = (page: Page, theme: string) =>
  page.evaluate(
    (name) => document.documentElement.setAttribute("theme", name),
    theme,
  );

export const setDirection = (page: Page, dir: "ltr" | "rtl") =>
  page.evaluate((dir) => {
    document.dir = dir;
  }, dir);

/**
 * Whether an input's value fits inside its padding. An input's scrollWidth
 * doesn't grow with clipped text, so this measures the text itself.
 */
export const valueFits = (input: Locator) =>
  input.evaluate(async (node: HTMLInputElement) => {
    await document.fonts.ready;
    const style = getComputedStyle(node);
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return false;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const spacing = Number.parseFloat(style.letterSpacing) || 0;
    const text =
      context.measureText(node.value).width + spacing * node.value.length;
    const room =
      node.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    return text <= room;
  });
