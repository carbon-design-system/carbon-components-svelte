import type { Page } from "statius/test";

/**
 * Text that is cut in a way plautus's `fits` doesn't see:
 *
 * - `no dots`: a field shows part of its value or placeholder without an
 *   ellipsis. The value is no text node, so `fits` can't read it.
 * - `end padding`: cut text runs closer to the end of its row than 8px, or
 *   than what the row starts with when that is less.
 */
function findCuts() {
  const ROW =
    "[role=option], [role=treeitem], [role=menuitem], [role=tab], td, th, li, button, a";
  // An ellipsis would move the text off its chips.
  const SCROLLS = ".bx--token-search input";
  const MIN_PADDING = 8;
  const TOLERANCE = 1;
  const px = Number.parseFloat;
  const isShown = (element: Element) =>
    element.checkVisibility({
      opacityProperty: true,
      visibilityProperty: true,
    }) && !element.closest(".bx--visually-hidden");
  const nameOf = (element: Element) =>
    `${element.localName}${[...element.classList]
      .filter((name) => name.startsWith("bx--"))
      .map((name) => `.${name}`)
      .join("")}`;
  const found = new Set<string>();

  const context = document.createElement("canvas").getContext("2d");
  const fields = document.querySelectorAll<
    HTMLInputElement | HTMLSelectElement
  >("input:not([type=checkbox], [type=radio], [type=range]), select");
  for (const field of fields) {
    const style = getComputedStyle(field);
    const text =
      field instanceof HTMLSelectElement
        ? field.selectedOptions[0]?.label
        : field.value || field.placeholder;
    if (
      !context ||
      !text ||
      style.textOverflow === "ellipsis" ||
      field === document.activeElement ||
      field.matches(SCROLLS) ||
      !isShown(field)
    )
      continue;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.letterSpacing = style.letterSpacing;
    const room =
      field.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
    if (room > 0 && context.measureText(text).width > room + TOLERANCE)
      found.add(`no dots | ${nameOf(field)}`);
  }

  for (const element of document.body.querySelectorAll<HTMLElement>("*")) {
    if (element.scrollWidth <= element.clientWidth + TOLERANCE) continue;
    const style = getComputedStyle(element);
    const row = element.closest(ROW);
    if (
      !row ||
      style.textOverflow !== "ellipsis" ||
      style.overflowX === "visible" ||
      element.matches("input, select") ||
      !isShown(element)
    )
      continue;
    const isRtl = style.direction === "rtl";
    const outer = row.getBoundingClientRect();
    const inset = (box: DOMRect) => ({
      start: isRtl ? outer.right - box.right : box.left - outer.left,
      end: isRtl ? box.left - outer.left : outer.right - box.right,
    });
    const own = inset(element.getBoundingClientRect());
    // A collapsed rail hides the text past its end.
    if (own.start >= outer.width - TOLERANCE) continue;
    const end = own.end + px(style.paddingInlineEnd);
    // Its own padding counts first: a dot or a bar may stand before the text.
    const starts = [
      px(getComputedStyle(row).paddingInlineStart) || MIN_PADDING,
    ];
    const texts = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { currentNode: text } = texts;
      if (!text.parentElement || !isShown(text.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const box of range.getClientRects())
        if (box.width > TOLERANCE) starts.push(inset(box).start);
    }
    for (const icon of row.querySelectorAll("svg"))
      if (isShown(icon)) starts.push(inset(icon.getBoundingClientRect()).start);
    if (end < Math.min(...starts, MIN_PADDING) - TOLERANCE)
      found.add(`end padding | ${nameOf(row)} > ${nameOf(element)}`);
  }
  return [...found];
}

/** The cuts on the page, such as `no dots | select.bx--select-input`. */
export async function badCuts(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Two frames, for what a component measures and then places.
    for (let frame = 0; frame < 2; frame++) {
      // eslint-disable-next-line no-await-in-loop -- one after the other
      await new Promise(requestAnimationFrame);
    }
  });
  const found = await page.evaluate(findCuts);
  if (found.length === 0) return found;
  // A component may still be measuring itself, so look once more.
  await page.waitForTimeout(300);
  return page.evaluate(findCuts);
}
