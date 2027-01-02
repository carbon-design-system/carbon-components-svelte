import type { Page } from "statius/test";

type Box = { name: string; parent: number; left: number; right: number };

/**
 * Every box the page draws, in document order, with its distance from the
 * window's left and right edges and the index of the box around it.
 */
const boxes = (page: Page) =>
  page.evaluate(() => {
    // A graphic, code and numbers run from left to right in either
    // direction, `bdi` follows its text, and a hidden label has no place of
    // its own.
    const SKIP =
      "svg *, canvas, pre *, kbd *, bdi, body [dir=ltr], body [dir=ltr] *, .bx--visually-hidden, .bx--assistive-text";
    const width = document.documentElement.clientWidth;
    const indexes = new Map<Element, number>();
    const found: Box[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      // Such as a closed calendar, built once the pointer is over its field.
      if (getComputedStyle(element).visibility === "hidden") continue;
      const { width: w, height, left, right } = element.getBoundingClientRect();
      if (w === 0 || height === 0 || element.matches(SKIP)) continue;
      // The words of a sentence keep their order, so what is inline in one
      // sits where its language puts it.
      if (getComputedStyle(element).display.startsWith("inline")) {
        const { parentElement: parent } = element;
        const words = [...(parent?.childNodes ?? [])].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.data.trim(),
        );
        if (words) continue;
      }
      let around = element.parentElement;
      while (around && !indexes.has(around)) around = around.parentElement;
      indexes.set(element, found.length);
      found.push({
        name:
          [...element.classList].find((name) => name.startsWith("bx--")) ??
          element.localName,
        parent: (around && indexes.get(around)) ?? -1,
        left,
        right: width - right,
      });
    }
    return found;
  });

async function boxesIn(
  page: Page,
  dir: "ltr" | "rtl",
  open: () => Promise<unknown>,
  settle: number,
) {
  await open();
  await page.waitForFunction(() => document.querySelector("#app > *"));
  await page.evaluate(async (dir) => {
    document.documentElement.dir = dir;
    await document.fonts.ready;
    // Two frames, for what a component measures and then places.
    for (let frame = 0; frame < 2; frame++) {
      // eslint-disable-next-line no-await-in-loop -- one after the other
      await new Promise(requestAnimationFrame);
    }
    for (const animation of document.getAnimations()) animation.cancel();
  }, dir);
  if (settle > 0) await page.waitForTimeout(settle);
  return boxes(page);
}

/**
 * Whether the browser has the web fonts. A page that is the first to need one
 * measures its text in the fallback font in LTR only.
 */
let fontsLoaded = false;

/** Room for a subpixel at each end, and a border drawn on one side. */
const TOLERANCE = 2;

/**
 * The boxes of the page `open` opens that do not sit as far from the right
 * edge in RTL as from the left edge in LTR. Of nested ones it lists the
 * outermost, which moves the others with it. `settle` is how many
 * milliseconds to give a component that places its content late.
 */
export async function unmirrored(
  page: Page,
  open: () => Promise<unknown>,
  settle = 0,
) {
  if (!fontsLoaded) {
    await open();
    await page.evaluate(() =>
      Promise.all([...document.fonts].map((font) => font.load())),
    );
    fontsLoaded = true;
  }
  const ltr = await boxesIn(page, "ltr", open, settle);
  const rtl = await boxesIn(page, "rtl", open, settle);
  if (ltr.length !== rtl.length) return ["draws other boxes in RTL"];

  const misplaced = new Set<number>();
  const names = new Set<string>();
  for (const [index, box] of ltr.entries()) {
    const mirror = rtl[index];
    if (misplaced.has(box.parent)) misplaced.add(index);
    else if (
      Math.abs(box.left - mirror.right) > TOLERANCE ||
      Math.abs(box.right - mirror.left) > TOLERANCE
    ) {
      misplaced.add(index);
      names.add(box.name);
    }
  }
  return [...names].sort();
}
