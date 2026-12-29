import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { measurePopover } from "./helpers/popover";
import { nextFrames } from "./helpers/timers";

// A portalled Popover, and the Toggletip built on it, fits in the window
// and points its caret at the anchor: on the page and in a Modal, at 320
// and 1280 px, after the window resizes while it is open, and in RTL. The
// placement class always names a real placement.

const PLACEMENT =
  /^bx--popover--((top|bottom)(-(left|right))?|(left|right)(-(top|bottom))?)$/;

const EDGE = /-(left|right|top|bottom)$/;

/**
 * Waits for the popover to settle, then checks where it sits. Toggletip and
 * a centered Popover center the caret on the anchor. A start- or end-aligned
 * Popover keeps Carbon's caret, 20px in from its corner, on the anchor.
 */
async function expectFits(button: Locator, label: string) {
  await expect(async () => {
    const m = await measurePopover(button);
    expect(m.placement, label).toMatch(PLACEMENT);
    const centered = label.startsWith("toggletip") || !EDGE.test(m.placement);
    expect(Math.abs(m.caretOffset), `${label}: caret`).toBeLessThanOrEqual(
      centered ? 1 : m.anchorHalf,
    );
    expect(m.left, `${label}: left`).toBeGreaterThanOrEqual(0);
    expect(m.right, `${label}: right`).toBeLessThanOrEqual(m.width);
    expect(m.top, `${label}: top`).toBeGreaterThanOrEqual(0);
    expect(m.bottom, `${label}: bottom`).toBeLessThanOrEqual(m.height);
  }).toPass({ timeout: 2000 });
}

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 640 });
}

for (const dir of ["ltr", "rtl"] as const)
  for (const where of ["page", "modal"] as const)
    test(`${where === "modal" ? "in a Modal" : "on the page"}, ${dir}: the caret points at the anchor and the content stays in the window`, async ({
      page,
    }) => {
      await resize(page, 320);
      await page.goto(`/popover-portal-fit.html?dir=${dir}`);
      await page.evaluate(() => document.fonts.ready);
      if (where === "modal") {
        await page.getByRole("button", { name: "Open modal" }).click();
        await expect(
          page.getByRole("dialog", { name: "Popover in a Modal" }),
        ).toBeVisible();
      }
      for (const kind of ["toggletip", "popover"] as const) {
        const button = page.getByTestId(`${where}-${kind}`).getByRole("button");
        for (const [from, to] of [
          [320, 1280],
          [1280, 320],
        ]) {
          await resize(page, from);
          await button.click();
          await expectFits(button, `${kind} at ${from} px`);
          await resize(page, to);
          await expectFits(button, `${kind} from ${from} to ${to} px`);
          await button.click();
          await expect(page.locator(".bx--popover--portal")).toHaveCount(0);
        }
      }
    });

test("a new align while open takes its own side and edge", async ({ page }) => {
  await resize(page, 1280);
  await page.goto("/popover-portal-fit.html");
  const button = page.getByRole("button", { name: "Popover on the page" });
  await button.click();
  // The open popover may cover these buttons.
  await page
    .getByRole("button", { name: "Align right-end" })
    .dispatchEvent("click");
  // The anchor sits near the top, so `right-end` fits as `right-top`.
  await expect(page.locator(".bx--popover--portal")).toHaveClass(
    /bx--popover--right-top/,
  );
  await page
    .getByRole("button", { name: "Align bottom-start" })
    .dispatchEvent("click");
  const popover = page.locator(".bx--popover--portal");
  await expect(popover).toHaveClass(/bx--popover--bottom-left/);
  await expect(async () => {
    const [anchor, box] = await Promise.all([
      button.boundingBox(),
      popover.boundingBox(),
    ]);
    expect(box?.y).toBeGreaterThan((anchor?.y ?? 0) + (anchor?.height ?? 0));
    expect(Math.abs((box?.x ?? 0) - (anchor?.x ?? 0))).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 2000 });
});

for (const dir of ["ltr", "rtl"] as const)
  test(`a popover leaves the window with its anchor and the page doesn't scroll sideways, ${dir}`, async ({
    page,
  }) => {
    await resize(page, 640);
    await page.goto(`/popover-portal-fit.html?dir=${dir}`);
    await page.getByRole("button", { name: "Popover on the page" }).click();
    const popover = page.locator(".bx--popover--portal");
    await expect(popover).toBeVisible();
    const read = () =>
      popover.evaluate((el) => {
        const { left, right, width } = el.getBoundingClientRect();
        const { scrollWidth, clientWidth } = document.documentElement;
        return {
          inView: right > 0 && left < clientWidth,
          width,
          sideways: scrollWidth - clientWidth,
        };
      });
    const { width } = await read();
    const gone = { inView: false, width, sideways: 0 };

    // As a table that scrolls does with a cell.
    await page.getByTestId("page-popover").evaluate((anchor) => {
      if (anchor.parentElement) anchor.parentElement.style.overflow = "hidden";
      anchor.style.insetInlineStart = "800px";
    });
    await expect.poll(read).toEqual(gone);

    // A resize fits an open popover again.
    await resize(page, 600);
    for (let i = 0; i < 4; i++) await nextFrames(page);
    expect(await read()).toEqual(gone);
  });
