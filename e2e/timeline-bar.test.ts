import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/** How far the line of today is from the middle of the timeline's view. */
function fromMiddle() {
  const box = (selector: string) =>
    document.querySelector(selector)?.getBoundingClientRect() ?? new DOMRect();
  const view = box(".bx--data-table-content");
  const pinned = box("thead .bx--table-column--pinned-start").width;
  const isRtl = document.dir === "rtl";
  const flag = box(".bx--viz-timeline-axis__today");
  const today = isRtl ? flag.right : flag.left;
  const middle = (view.left + view.right + (isRtl ? -pinned : pinned)) / 2;
  return Math.round(Math.abs(today - middle));
}

/** The rows whose dates are cut by an edge or a pinned column. */
function cutDates() {
  const view = document
    .querySelector(".bx--data-table-content")
    ?.getBoundingClientRect();
  const pinned = document
    .querySelector("thead .bx--table-column--pinned-start")
    ?.getBoundingClientRect();
  if (!view || !pinned) return ["no table"];
  const isRtl = document.dir === "rtl";
  const left = isRtl ? view.left : pinned.right;
  const right = isRtl ? pinned.left : view.right;
  return [...document.querySelectorAll(".bx--viz-timeline-bar__dates")]
    .filter((dates) => {
      const box = dates.getBoundingClientRect();
      return box.left < left - 1 || box.right > right + 1;
    })
    .map((dates) => dates.textContent?.trim());
}

test.describe("TimelineBar", () => {
  test("has no axe violations", async ({ page }) => {
    await page.goto("/timeline-bar.html");
    await expect(page.locator(".bx--viz-timeline-bar")).toHaveCount(10);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("starts at today, and keeps the middle day in each zoom", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/timeline-bar.html?zoom=weeks");
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
    await page.getByRole("tab", { name: "Months" }).click();
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
    await page.getByRole("tab", { name: "Weeks" }).click();
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
  });

  test("shows all dates wherever the timeline is", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/timeline-bar.html?zoom=weeks");
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
    for (const left of [272, 900, 1800, 9999]) {
      await page.locator(".bx--data-table-content").evaluate((node, x) => {
        node.scrollLeft = x;
      }, left);
      expect(await page.evaluate(cutDates)).toEqual([]);
    }
  });

  test("brings today back with a button, right-to-left too", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/timeline-bar.html?zoom=weeks");
    await page.evaluate(() => {
      document.dir = "rtl";
      const scroller = document.querySelector(".bx--data-table-content");
      if (scroller) scroller.scrollLeft = -2600;
    });
    expect(await page.evaluate(fromMiddle)).toBeGreaterThan(300);
    expect(await page.evaluate(cutDates)).toEqual([]);
    await page.getByRole("button", { name: "Today" }).click();
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
  });

  test("keeps the name and the sort icon in view", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/timeline-bar.html?zoom=weeks");
    await expect.poll(() => page.evaluate(fromMiddle)).toBeLessThan(3);
    await page.getByRole("button", { name: "Schedule" }).click();
    for (const dir of ["ltr", "rtl"]) {
      const cut = await page.evaluate((dir) => {
        document.dir = dir;
        const view = document.querySelector(".bx--data-table-content");
        if (!view) return ["no table"];
        view.scrollLeft = dir === "rtl" ? -1200 : 1200;
        const edges = view.getBoundingClientRect();
        return [
          ...document.querySelectorAll(
            "thead .bx--table-sort--active :is(.bx--table-header-label, .bx--table-sort__icon)",
          ),
        ]
          .map((node) => node.getBoundingClientRect())
          .filter((box) => box.left < edges.left || box.right > edges.right)
          .length;
      }, dir);
      expect(cut).toBe(0);
    }
  });

  test("doesn't scroll a table that shows today", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 600 });
    await page.goto("/timeline-bar.html");
    await expect(page.locator(".bx--viz-timeline-axis")).toBeVisible();
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    expect(
      await page
        .locator(".bx--data-table-content")
        .evaluate((node) => node.scrollLeft),
    ).toBe(0);
  });
});
