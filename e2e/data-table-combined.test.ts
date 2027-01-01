import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const text = (page: Page) => page.locator(".bx--table-row-message__text");

/** How far the message starts from the start of a cell above it. */
async function gap(page: Page, cell: string) {
  const a = await text(page).boundingBox();
  const b = await page.locator(`tr[data-row='payments'] ${cell}`).boundingBox();
  if (!a || !b) return null;
  const rtl = (await page.locator("main[dir='rtl']").count()) > 0;
  return Math.round(rtl ? b.x + b.width - a.x - a.width : a.x - b.x);
}

for (const query of ["", "&rtl"]) {
  test(`a message stays below a pinned name while the table scrolls (${query})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 600 });
    await page.goto(`/data-table-combined.html?changes${query}`);
    await expect.poll(() => gap(page, "[data-edit-key='reason']")).toBe(16);

    await page.setViewportSize({ width: 560, height: 600 });
    const name = ".bx--table-column--pinned-start-edge";
    await expect.poll(() => gap(page, name)).toBe(8);
    await page.locator(".bx--data-table-content").evaluate(
      (el, by) => {
        el.scrollLeft = by;
      },
      query ? -150 : 150,
    );
    await expect(text(page)).toBeInViewport({ ratio: 1 });
    expect(await gap(page, name)).toBe(8);
  });
}

test("a message with a long word stays where it is, and the table as wide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1056, height: 600 });
  const message = `Say why: ${"incident_2027_03_17_payments_".repeat(4)}`;
  await page.goto(`/data-table-combined.html?changes&message=${message}`);
  await expect(text(page)).toBeVisible();
  const row = page.locator(".bx--table-row-message");
  const changes = await row.evaluate(async (el) => {
    let count = 0;
    new MutationObserver((list) => {
      count += list.length;
    }).observe(el, { attributeFilter: ["class"] });
    for (let frame = 0; frame < 20; frame++) {
      // eslint-disable-next-line no-await-in-loop -- one frame after the other
      await new Promise(requestAnimationFrame);
    }
    return count;
  });
  // The first one or two are the table finding its place.
  expect(changes).toBeLessThan(3);
  expect((await row.boundingBox())?.width).toBe(1056);
});

for (const [size, width] of [
  ["compact", 48],
  ["short", 64],
  ["medium", 80],
  ["", 96],
] as const) {
  test(`the edit buttons have room in a fixed layout (${size || "default"})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.goto(`/data-table-combined.html?fixed&changes&size=${size}`);
    const cell = page.locator("tr[data-row='payments'] .bx--table-column-edit");
    await expect(cell).toBeVisible();
    expect((await cell.boundingBox())?.width).toBe(width);
  });
}

for (const action of ["keep", "cancel"]) {
  test(`the tooltip of ${action} shows above the row, over a pinned heading`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1180, height: 500 });
    await page.goto("/data-table-combined.html?ungrouped&editing=payments");
    await page.locator(`[data-edit-action='${action}']`).hover();
    const place = () =>
      page.evaluate((name) => {
        const tooltip = [
          ...document.querySelectorAll(".bx--assistive-text, [role='tooltip']"),
        ].find(
          (el) =>
            el.textContent?.trim().toLowerCase().startsWith(name) &&
            el.checkVisibility({ visibilityProperty: true }) &&
            el.getBoundingClientRect().width > 1,
        );
        if (!tooltip) return null;
        const { left, right, top, bottom } = tooltip.getBoundingClientRect();
        const y = (top + bottom) / 2;
        const row = document.querySelector("tr[data-row='payments']");
        return {
          above: bottom <= (row?.getBoundingClientRect().top ?? 0),
          inFront: [left + 4, (left + right) / 2, right - 4].every((x) =>
            tooltip.contains(document.elementFromPoint(x, y)),
          ),
        };
      }, action);
    await expect.poll(place).toEqual({ above: true, inFront: true });
  });
}
