import { pixels } from "plautus";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/data-table-header-groups.html");
});

test("a DataTable with header groups has no detectable accessibility violations", async ({
  page,
}) => {
  await expect(
    page
      .getByTestId("plain")
      .getByRole("columnheader", { name: "Q1", exact: true }),
  ).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});

test("each header row is as tall as a row of the table's size", async ({
  page,
}) => {
  const heights = await page.evaluate(() =>
    ["compact", "short", "medium", "default", "tall"].map((size) =>
      [...document.querySelectorAll(`[data-testid="${size}"] thead tr`)].map(
        (row) => Math.floor(row.getBoundingClientRect().height),
      ),
    ),
  );
  expect(heights).toEqual([
    [24, 24],
    [32, 32],
    [40, 40],
    [48, 48],
    [64, 64],
  ]);
});

test("both header rows of a sticky header stay in view", async ({ page }) => {
  const [before, after] = await page.getByTestId("sticky").evaluate((el) => {
    const scroller = el.querySelector(".bx--data-table_inner-container");
    if (!scroller) throw new Error("missing scroller");
    const tops = () =>
      [...el.querySelectorAll("thead th")].map(
        (cell) => cell.getBoundingClientRect().top,
      );
    const start = tops();
    scroller.scrollTop = 150;
    if (scroller.scrollTop !== 150) throw new Error("did not scroll");
    return [start, tops()];
  });
  expect(after).toEqual(before);
});

test("a group's name stays in view while its columns scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const offset = await page.getByTestId("plain").evaluate((el) => {
    const scroller = el.querySelector(".bx--data-table-content");
    const heading = el.querySelector(".bx--table-header-group");
    const name = heading?.firstElementChild;
    if (!scroller || !heading || !name) throw new Error("missing node");
    const edge = scroller.getBoundingClientRect().left;
    scroller.scrollLeft = heading.getBoundingClientRect().left - edge + 40;
    return name.getBoundingClientRect().left - edge;
  });
  expect(offset).toBe(16);
});

test("one line runs from the top of the header to the last row", async ({
  page,
}) => {
  // The line, `$border-subtle-selected`, is lighter than a selected row.
  const LINE = "rgb(198, 198, 198)";
  for (const [id, scrollTop] of [
    ["default", 0],
    ["loading", 0],
    ["sticky", 0],
    ["sticky", 150],
  ] as const) {
    const table = page.getByTestId(id);
    const clips = await table.evaluate((el, scrollTop) => {
      el.scrollIntoView({ block: "center" });
      const scroller = el.querySelector(".bx--data-table_inner-container");
      if (scroller) scroller.scrollTop = scrollTop;
      const box = (
        scroller ?? el.querySelector("table")
      )?.getBoundingClientRect();
      if (!box) throw new Error("missing table");
      return [...el.querySelectorAll(".bx--table-header-group")].map(
        (cell) => ({
          x: Math.round(cell.getBoundingClientRect().left) - 2,
          y: Math.round(box.top),
          width: 4,
          height: Math.round(box.height),
        }),
      );
    }, scrollTop);
    expect(clips).toHaveLength(3);
    for (const clip of clips) {
      const image = await pixels(await page.screenshot({ clip }));
      // The rows where the line's column shows something else. A body row's
      // own border may cross it, 1px at a time.
      const gaps = Array.from({ length: clip.width }, (_, x) =>
        Array.from({ length: clip.height }, (_, y) => y).filter(
          (y) => image.at(x, y) !== LINE,
        ),
      ).reduce((best, next) => (next.length < best.length ? next : best));
      const where = `${id} at ${scrollTop}`;
      expect
        .soft(
          gaps.filter((y) => y < 96),
          where,
        )
        .toEqual([]);
      expect
        .soft(
          gaps.filter((y, i) => y === gaps[i - 1] + 1),
          where,
        )
        .toEqual([]);
    }
  }
});
