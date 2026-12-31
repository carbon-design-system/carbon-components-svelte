import { pixels } from "plautus";
import type { Page } from "statius/test";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";

const SCROLLER = [
  ".bx--data-table-virtual",
  ".bx--data-table_inner-container",
  ":not(.bx--data-table-virtual) > .bx--data-table-content",
].join();

const scroll = (page: Page, left: number, top = 0) =>
  page.locator(SCROLLER).evaluate(
    (element, [left, top]) => {
      element.scrollTo(left, top);
    },
    [left, top] as const,
  );

/** The left and right edge of each cell in a row. */
const lefts = (page: Page, row: string) =>
  page.locator(`${row} > *`).evaluateAll((cells) =>
    cells.map((cell) => {
      const { left, right } = cell.getBoundingClientRect();
      return { left: Math.round(left), right: Math.round(right) };
    }),
  );

const ROW = "tbody tr[data-row='PO-48212']";

for (const [query, start] of [
  ["amount", 2],
  ["amount&batch&expandable&auto", 4],
  ["amount&rtl&batch", 3],
  ["amount&reorderable&batch", 4],
  ["amount&sticky&rows=20", 2],
  ["amount&virtual&rows=60", 2],
  ["amount&columnGroups&sticky&rows=20", 2],
] as const) {
  test(`pinned columns stay, and the rest scrolls (${query})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await page.goto(`/data-table-pins.html?${query}`);
    await expect(page.locator(ROW)).toBeVisible();
    await expect(
      page.locator(".bx--data-table-pins--start.bx--data-table-pins--end"),
    ).toHaveCount(1);
    const before = await lefts(page, ROW);
    const by = query.includes("rtl") ? 40 : -40;
    await scroll(page, -by);

    const after = await lefts(page, ROW);
    const end = after.length - 2;
    const moved = after.map(({ left }, i) => left - before[i].left);
    expect(moved.map((x) => Math.abs(x) > 1)).toEqual(
      moved.map((_, i) => i >= start && i < end),
    );
    expect(moved[start]).toBe(by);
    // Next to each other, with the header above
    for (const i of Array.from({ length: start - 1 }, (_, i) => i)) {
      const [a, b] = query.includes("rtl")
        ? [after[i].left, after[i + 1].right]
        : [after[i].right, after[i + 1].left];
      expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    }
  });
}

for (const query of ["sticky&rows=20", "virtual&rows=60"]) {
  test(`the header covers the rows under it (${query})`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await page.goto(`/data-table-pins.html?${query}`);
    await expect(page.locator(ROW)).toBeVisible();
    await scroll(page, 100, 60);
    const covered = await page.locator("thead th").evaluateAll((cells) =>
      cells
        .filter((th) => th.className.includes("pinned"))
        .map((th) => {
          const { left, top, width, height } = th.getBoundingClientRect();
          const hit = document.elementFromPoint(
            left + width / 2,
            top + height / 2,
          );
          return th.contains(hit);
        }),
    );
    expect(covered).toEqual([true, true, true]);
  });
}

for (const [width, pins] of [
  [900, "start end"],
  [600, "start"],
  [420, ""],
] as const) {
  test(`pins leave room to scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 500 });
    await page.goto("/data-table-pins.html?amount");
    const table = page.locator("div:has(> .bx--data-table-content)");
    for (const side of ["start", "end"]) {
      await expect(table).toHaveClass(
        pins.includes(side)
          ? new RegExp(`pins--${side}`)
          : new RegExp(`^(?!.*pins--${side})`),
      );
    }
  });
}

test("a control that takes focus isn't under a pin", async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 500 });
  await page.goto("/data-table-pins.html");
  const link = page.getByRole("link", { name: "Rotterdam" });
  await expect(link).toBeVisible();
  await scroll(page, 330);
  await page.getByRole("link", { name: "Munich" }).focus();
  await scroll(page, 330);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();

  const box = await link.boundingBox();
  const pin = await page
    .locator(`${ROW} .bx--table-column--pinned-start-edge`)
    .boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual((pin?.x ?? 0) + (pin?.width ?? 0));
});

test("a column pinned to the end is resized at its start", async ({ page }) => {
  await page.goto("/data-table-pins.html?amount&resizable");
  const handle = page.getByRole("separator", { name: /Amount/ });
  await expect(handle).toHaveAttribute("aria-valuenow", /\d/);
  const width = Number(await handle.getAttribute("aria-valuenow"));
  const box = await handle.boundingBox();
  const header = await page
    .getByRole("columnheader", { name: /Amount/ })
    .boundingBox();
  if (!box || !header) throw new Error("no box");
  expect(box.x).toBeCloseTo(header.x, 0);

  await page.mouse.move(box.x + 4, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x - 36, box.y + 10);
  await page.mouse.up();
  await expect(handle).toHaveAttribute("aria-valuenow", String(width + 40));
  expect((await handle.boundingBox())?.x).toBeCloseTo(box.x - 40, 0);

  await handle.press("ArrowLeft");
  await expect(handle).toHaveAttribute("aria-valuenow", String(width + 50));
});

test("a column that let go acts like the rest under a sticky header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 500 });
  await page.goto("/data-table-pins.html?amount&resizable&sticky&rows=20");
  const handle = page.getByRole("separator", { name: /Amount/ });
  await handle.focus();
  const header = page.getByRole("columnheader", { name: /Amount/ });
  await expect(header).toBeInViewport({ ratio: 1 });

  const width = Number(await handle.getAttribute("aria-valuenow"));
  await handle.press("ArrowRight");
  await expect(handle).toHaveAttribute("aria-valuenow", String(width + 10));
});

test("a sort button in a column that let go scrolls into view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 500 });
  await page.goto("/data-table-pins.html?sticky&rows=20");
  await scroll(page, 60);
  const header = page.locator("thead th").first();
  await header.getByRole("button").focus();
  await expect(header).toBeInViewport({ ratio: 1 });
});

// At 420px there is no room for the pins.
for (const [query, width] of [
  ["batch", 420],
  ["batch&sticky&rows=20", 420],
  ["batch", 800],
  ["batch&sticky&rows=20", 800],
  ["batch&sticky&rows=20&rtl", 800],
] as const) {
  test(`the ring of select all is whole (${query}, ${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 500 });
    await page.goto(`/data-table-pins.html?${query}`);
    await page.locator("thead input").focus();
    const box = await page.locator("thead .bx--checkbox-label").boundingBox();
    if (!box) throw new Error("no checkbox");
    const around = 8;
    const image = await pixels(
      await page.screenshot({
        clip: { ...box, x: box.x - around, width: box.width + 2 * around },
      }),
    );
    const outside = Array.from({ length: around }, (_, x) => x);
    const y = image.height / 2;
    const focus = await cssColor(page, "var(--cds-focus)");
    const ringWidth = (side: number[]) =>
      side.filter((x) => image.at(x, y) === focus).length;
    expect(ringWidth(outside)).toBe(2);
    expect(ringWidth(outside.map((x) => image.width - 1 - x))).toBe(2);
  });
}
