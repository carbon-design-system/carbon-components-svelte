import type { Locator } from "statius/test";

/**
 * The colors a soft `Kbd` paints, with every fill and tint behind it mixed:
 * `fill` around the keys, `surface` behind them, `text` on them, and `label`,
 * the text of `host`. Set `under` to the selector of an element that is behind
 * the keys but doesn't contain them, such as an input.
 */
export const kbdColors = (host: Locator, under?: string) =>
  host.evaluate((host, under) => {
    for (const animation of document.getAnimations()) animation.finish();
    const keys = host.querySelector(".bx--kbd__platform--other");
    if (!keys) throw new Error("no keys");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("no canvas");
    // Paints one color over the last and returns the result.
    const paint = (color: string, alpha = 1) => {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    };
    const behind: Element[] = [];
    for (let el: Element | null = keys; el; el = el.parentElement)
      behind.unshift(el);
    const input = under && host.querySelector(under);
    if (input) behind.push(input);
    let fill = "";
    for (const el of behind) fill = paint(getComputedStyle(el).backgroundColor);
    const tint = getComputedStyle(keys, "::after");
    const surface = paint(tint.backgroundColor, Number(tint.opacity));
    const text = paint(getComputedStyle(keys).color);
    paint(fill);
    const label = paint(getComputedStyle(host).color);
    return { fill, surface, text, label };
  }, under);
