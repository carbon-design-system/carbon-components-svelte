import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DueLine", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/due-line.html");
    await expect(
      page.locator(".bx--due-scale__hour:not(.bx--due-scale__hour--hidden)"),
    ).not.toHaveCount(0);
  });

  test("lines up now in every row and in the hours", async ({ page }) => {
    const tables = await page.locator(".bx--data-table").evaluateAll((nodes) =>
      nodes.map((table) => {
        const label = table
          .querySelector(".bx--due-scale__now")
          ?.getBoundingClientRect();
        return {
          at: label ? label.x + label.width / 2 : 0,
          rows: [...table.querySelectorAll(".bx--due-line__now")].map((now) => {
            const box = now.getBoundingClientRect();
            return {
              x: box.x,
              gap: (now.closest("td")?.offsetHeight ?? 0) - box.height,
            };
          }),
        };
      }),
    );

    expect(tables).toHaveLength(2);
    for (const { at, rows } of tables) {
      expect(rows).toHaveLength(8);
      for (const row of rows) {
        expect(Math.abs(row.x - at)).toBeLessThanOrEqual(1);
        // The rules between the rows.
        expect(row.gap).toBeLessThanOrEqual(2);
      }
    }
  });

  test("keeps the hours apart at any width", async ({ page }) => {
    const gaps = await page
      .locator(".bx--due-scale__hours")
      .evaluateAll((scales) =>
        scales.map((scale) => {
          const edge = scale.getBoundingClientRect();
          const boxes = [...scale.children]
            .filter((label) => getComputedStyle(label).visibility === "visible")
            .map((label) => label.getBoundingClientRect())
            .sort((a, b) => a.left - b.left);
          return {
            labels: boxes.length,
            least: Math.min(
              ...boxes.slice(1).map((box, i) => box.left - boxes[i].right),
            ),
            inside:
              boxes[0].left >= edge.left - 1 &&
              boxes[boxes.length - 1].right <= edge.right + 1,
          };
        }),
      );

    expect(gaps).toHaveLength(5);
    for (const { labels, least, inside } of gaps) {
      expect(labels).toBeGreaterThan(1);
      expect(least).toBeGreaterThanOrEqual(7);
      expect(inside).toBe(true);
    }
  });

  test("names its column and has no accessibility violations", async ({
    page,
  }) => {
    await expect(
      page.getByRole("columnheader", { name: "Time", exact: true }),
    ).toHaveCount(2);
    await parity(page).toHold("axe", { include: "#app" });
  });
});
