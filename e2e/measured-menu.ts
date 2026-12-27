import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";

/**
 * Reading a windowed, measured listbox menu in a real browser.
 *
 * Every listbox component that derives its offsets from measured option
 * heights is asked the same questions. Does the scrollbar span the real list,
 * do the options abut one another, is the option you arrowed onto actually on
 * screen? Only a layout engine can answer any of them. These are shared so each
 * component's test file states what it is checking rather than how to look.
 */

/** Rects are fractional; a pixel of slack keeps rounding out of the way. */
export const SLACK = 1;

/**
 * Resolves once the open menu holds still: its scroll offset, its height and
 * every rendered option's box are the same for two frames in a row. A scroll
 * event lands a frame after the scroll, and the options it renders are
 * measured, and the offsets corrected, a frame or two after that.
 */
export function menuSettled(page: Page) {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const read = () => {
          const menu = document.querySelector('[role="listbox"]');
          if (!(menu instanceof HTMLElement)) return "";
          return [menu.scrollTop, menu.scrollHeight]
            .concat(
              Array.from(menu.querySelectorAll('[role="option"]')).map(
                (option) => {
                  const box = option.getBoundingClientRect();
                  return `${box.top},${box.height}`;
                },
              ),
            )
            .join("|");
        };
        let last = read();
        let still = 0;
        let frames = 0;
        const tick = () => {
          const now = read();
          still = now === last ? still + 1 : 0;
          last = now;
          frames += 1;
          if (still >= 2 || frames > 120) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/**
 * Drive the menu to the true end of the list. One jump is not enough on its
 * own: options measured on the way down change the total height, so the end
 * moves while you are travelling towards it.
 *
 * Every jump, the last one included, waits for the menu to settle before it
 * is judged. A jump fires its scroll event a frame later, and a pinned window
 * only follows the scroll once the menu hears it.
 */
export async function scrollToEnd(page: Page) {
  let previous = -1;
  for (let attempt = 0; attempt < 20; attempt++) {
    const scrollTop = await page.evaluate(() => {
      const menu = document.querySelector('[role="listbox"]');
      if (!(menu instanceof HTMLElement)) return -1;
      menu.scrollTop = menu.scrollHeight;
      return menu.scrollTop;
    });
    await menuSettled(page);
    if (scrollTop === previous) return scrollTop;
    previous = scrollTop;
  }
  return previous;
}

/**
 * Type a filter into `field` and wait for the menu to settle on it.
 *
 * Settling is what the assertions rest on: the options a filter brings into
 * the window are only measured once they render, so the offsets a keystroke
 * produces sharpen over a frame or two before they are the real ones.
 *
 * `expectedCount` is the number of options the filter should leave, waited for
 * through `aria-setsize`. Leave it out when the match set drops below the
 * virtualization threshold, since an unwindowed list carries no `aria-setsize`.
 */
export async function filterBy(
  page: Page,
  field: Locator,
  text: string,
  expectedCount?: number,
) {
  await field.fill(text);
  if (expectedCount !== undefined) {
    await expect(page.getByRole("option").first()).toHaveAttribute(
      "aria-setsize",
      String(expectedCount),
    );
  }
  await menuSettled(page);
}

/** The menu's own scroll geometry. */
export function readMenuMetrics(page: Page) {
  return page.getByRole("listbox").evaluate((el) => ({
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    scrollTop: el.scrollTop,
  }));
}

/** Where the menu is scrolled to, which is what "the menu moved" means. */
export async function readMenuScrollTop(page: Page) {
  return (await readMenuMetrics(page)).scrollTop;
}

/** Every rendered option's box, in the order they are laid out. */
export function readOptionBoxes(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector('[role="listbox"]');
    if (!(menu instanceof HTMLElement)) return null;
    const menuBox = menu.getBoundingClientRect();
    const options = Array.from(menu.querySelectorAll('[role="option"]')).map(
      (option) => {
        const box = option.getBoundingClientRect();
        return {
          text: option.textContent?.trim() ?? "",
          top: box.top,
          bottom: box.bottom,
          height: box.height,
        };
      },
    );
    options.sort((a, b) => a.top - b.top);
    return { menu: { top: menuBox.top, bottom: menuBox.bottom }, options };
  });
}

export type OptionBoxes = NonNullable<
  Awaited<ReturnType<typeof readOptionBoxes>>
>;

/** Whether the option is wholly inside its menu's scroll viewport. */
export function isFullyInView(option: Locator) {
  return option.evaluate((el, slack) => {
    const menu = el.closest('[role="listbox"]');
    if (!(menu instanceof HTMLElement)) return null;
    const menuBox = menu.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return (
      box.top >= menuBox.top - slack && box.bottom <= menuBox.bottom + slack
    );
  }, SLACK);
}

/**
 * Arrow down one option and report whether the new highlight ends up fully in
 * view. The wait matters: it is the settled position being judged, after any
 * measurement batch has landed and had its chance to move the option.
 */
export async function stepDown(
  page: Page,
  field: Locator,
  highlighted: Locator,
) {
  await field.press("ArrowDown");
  await menuSettled(page);
  return isFullyInView(highlighted);
}

/**
 * Put the pointer on whatever option the menu's bottom edge runs through.
 * Measured placement asks whether an option is fully visible rather than
 * merely rendered, so a scroll toward a clipped one would pull the list out
 * from under the pointer.
 *
 * A mouse move rather than a locator hover, because hovering a locator scrolls
 * it into view first, which is the very thing being judged.
 */
async function hoverBottomEdge(page: Page) {
  const box = await page.getByRole("listbox").boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 3);
}

/** Options must abut one another: no blank gap, no overlap. */
export function expectContiguous(boxes: OptionBoxes) {
  expect(boxes.options.length).toBeGreaterThan(1);
  for (let index = 1; index < boxes.options.length; index++) {
    const gap = boxes.options[index].top - boxes.options[index - 1].bottom;
    expect(gap).toBeLessThan(SLACK);
    expect(gap).toBeGreaterThan(-SLACK);
  }
}

/** Rendered options must reach both edges of the viewport, leaving no blank. */
export function expectViewportCovered(boxes: OptionBoxes) {
  const first = boxes.options[0];
  const last = boxes.options[boxes.options.length - 1];
  expect(first.top).toBeLessThanOrEqual(boxes.menu.top + SLACK);
  expect(last.bottom).toBeGreaterThanOrEqual(boxes.menu.bottom - SLACK);
}

/** Assert the option list reads continuously and fills the menu. */
export async function expectMenuReadsContinuously(page: Page) {
  const boxes = await readOptionBoxes(page);
  expect(boxes).not.toBeNull();
  if (!boxes) return;
  expectContiguous(boxes);
  expectViewportCovered(boxes);
}

/** Assert the last rendered option is the one with `text`, wholly in view. */
export async function expectLastOptionShown(page: Page, text: string) {
  const boxes = await readOptionBoxes(page);
  expect(boxes).not.toBeNull();
  const last = boxes?.options.at(-1);

  expect(last?.text).toContain(text);
  expect(last?.top).toBeGreaterThanOrEqual((boxes?.menu.top ?? 0) - SLACK);
  expect(last?.bottom).toBeLessThanOrEqual((boxes?.menu.bottom ?? 0) + SLACK);
}

/** Assert hovering the option the bottom edge cuts off scrolls nothing. */
export async function expectHoverHoldsMenu(page: Page) {
  const held = await readMenuScrollTop(page);

  await hoverBottomEdge(page);
  await menuSettled(page);

  // The pointer moves no highlight, so nothing asks to bring the clipped
  // option fully into view and scroll the list out from under the reader.
  expect(await readMenuScrollTop(page)).toBe(held);
}

type FilteredMenu = {
  field: (page: Page) => Locator;
  itemCount: number;
  /** Rows shown for either tag, which halves the list. */
  matchCount: number;
};

/** Registers the tests a filtered menu passes, whichever component opens it. */
export function testFilteredMenu({
  field,
  itemCount,
  matchCount,
}: FilteredMenu) {
  test("hovering the option the bottom edge cuts off leaves the menu alone", async ({
    page,
  }) => {
    await expectHoverHoldsMenu(page);
  });

  test("options render at unequal heights while filtered", async ({ page }) => {
    await filterBy(page, field(page), "Even", matchCount);

    const boxes = await readOptionBoxes(page);
    const heights = new Set(boxes?.options.map((option) => option.height));

    // Without this the rest of the file would pass against a uniform list.
    expect(heights.size).toBeGreaterThan(1);
  });

  test("scrolling a filtered list to the end reveals the last match in full", async ({
    page,
  }) => {
    await filterBy(page, field(page), "Even", matchCount);
    await scrollToEnd(page);

    // The end being the real end rather than the one a single assumed row
    // height would have put there: the scrollbar has to account for the whole
    // length of the matches before arriving at it means anything.
    const metrics = await readMenuMetrics(page);
    expect(metrics.scrollHeight).toBeGreaterThan(matchCount * 40);

    // The last *matching* option, one of the tallest.
    await expectLastOptionShown(page, `Even item ${itemCount}`);
  });

  test("a filtered list reads continuously, with no gaps or overlaps", async ({
    page,
  }) => {
    await filterBy(page, field(page), "Even", matchCount);
    await scrollToEnd(page);

    await expectMenuReadsContinuously(page);
  });

  test("no offsets survive a filter that changes which options match", async ({
    page,
  }) => {
    // Measure one tag's options to the end of the list, then switch tags. Every
    // height now held describes an option that is no longer at that position.
    await filterBy(page, field(page), "Even", matchCount);
    await scrollToEnd(page);

    await filterBy(page, field(page), "Odd", matchCount);

    await expectMenuReadsContinuously(page);
    await scrollToEnd(page);
    const boxes = await readOptionBoxes(page);
    expect(boxes?.options.at(-1)?.text).toContain(`Odd item ${itemCount - 1}`);
  });
}
