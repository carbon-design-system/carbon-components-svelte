import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/data-table-layout.html");
  await expect(page.getByTestId("narrow")).toBeVisible();
});

test("a scrolled table's hidden text doesn't widen the page", async ({
  page,
}) => {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBe(clientWidth);
});

test("the checkbox column keeps its width in a narrow table", async ({
  page,
}) => {
  const cell = page.getByTestId("narrow").locator("tbody td").first();
  expect((await cell.boundingBox())?.width).toBe(40);
});

test("wrapped text keeps clear of the row's lines", async ({ page }) => {
  const rows = await page
    .getByTestId("wrapped")
    .locator("tbody tr")
    .evaluateAll((trs) =>
      (trs as HTMLTableRowElement[]).map((tr) => {
        const text = document.createRange();
        text.selectNodeContents(tr.cells[0]);
        const row = tr.getBoundingClientRect();
        return {
          height: row.height,
          above: text.getBoundingClientRect().top - row.top,
        };
      }),
    );
  expect(rows[0].above).toBeGreaterThanOrEqual(7);
  expect(rows[1].height).toBe(48);
});

test("a sticky table's footer cells sit under their columns", async ({
  page,
}) => {
  const [header, footer] = await page
    .getByTestId("sticky-footer")
    .evaluate((el) =>
      ["thead th", "tfoot td"].map((cells) =>
        [...el.querySelectorAll(cells)].map((cell) => {
          const { left, width } = cell.getBoundingClientRect();
          return { left, width };
        }),
      ),
    );
  expect(footer).toEqual(header);
});

test("a footer row is as high as the rows of each size", async ({ page }) => {
  const heights = await page
    .getByTestId("footer-sizes")
    .locator("table")
    .evaluateAll((tables) =>
      tables.map((table) =>
        ["tbody tr", "tfoot tr"].map(
          (row) => table.querySelector(row)?.getBoundingClientRect().height,
        ),
      ),
    );
  expect(heights).toEqual([24, 32, 40, 48, 64].map((h) => [h, h]));
});

test("a sortable tall header is as high as a tall row", async ({ page }) => {
  const rows = page.getByTestId("tall-sort").locator("tr");
  const [header, , row] = await rows.evaluateAll((trs) =>
    trs.map((tr) => Math.floor(tr.getBoundingClientRect().height)),
  );
  expect(header).toBe(row);
});

test("the first header lines up with its cells beside expand and checkbox columns", async ({
  page,
}) => {
  const starts = await page
    .getByTestId("expand-select")
    .locator("table")
    .evaluateAll((tables) =>
      (tables as HTMLTableElement[]).map((table) =>
        [table.rows[0], table.tBodies[0].rows[0]].map((row) => {
          const walker = document.createTreeWalker(
            row.cells[2],
            NodeFilter.SHOW_TEXT,
            (node) =>
              node.textContent?.trim()
                ? NodeFilter.FILTER_ACCEPT
                : NodeFilter.FILTER_SKIP,
          );
          const text = document.createRange();
          text.selectNodeContents(walker.nextNode() as Text);
          return text.getBoundingClientRect().left;
        }),
      ),
    );
  expect(starts).toHaveLength(2);
  for (const [header, cell] of starts) expect(header).toBeCloseTo(cell, 0);
});

test("a wrapped sortable header keeps its line height", async ({ page }) => {
  const tops = await page
    .getByTestId("expand-select")
    .getByRole("button", { name: "Approved plan for the year" })
    .locator(".bx--table-header-label")
    .evaluate((el) => {
      const text = document.createRange();
      text.selectNodeContents(el);
      return [
        ...new Set(
          [...text.getClientRects()].map(({ top }) => Math.round(top)),
        ),
      ];
    });
  expect(tops.length).toBeGreaterThan(1);
  expect(tops[1] - tops[0]).toBe(18);
});

test("a sorted tall header's arrow is on the name's line", async ({ page }) => {
  const { name, arrow } = await page
    .getByTestId("tall-sort")
    .getByRole("button", { name: "Cost" })
    .evaluate((button) => {
      const middle = (box: DOMRect) => box.top + box.height / 2;
      const text = document.createRange();
      const label = button.querySelector(".bx--table-header-label");
      const icon = button.querySelector(".bx--table-sort__icon");
      if (!label || !icon) throw new Error("missing node");
      text.selectNodeContents(label);
      return {
        name: middle(text.getBoundingClientRect()),
        arrow: middle(icon.getBoundingClientRect()),
      };
    });
  expect(Math.abs(name - arrow)).toBeLessThan(1);
});

test("a long word in a header stays in its column", async ({ page }) => {
  const outside = await page
    .getByTestId("long-word")
    .locator("th:last-child")
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const { left, right } = cell.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(cell);
        return [...text.getClientRects()].filter(
          (box) => box.width > 0 && (box.left < left || box.right > right),
        ).length;
      }),
    );
  expect(outside).toEqual([0, 0]);
});

test("a narrow sortable header breaks between words only", async ({ page }) => {
  for (const dir of ["ltr", "rtl"]) {
    const headers = await page
      .getByTestId(`narrow-sort-${dir}`)
      .locator("th")
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const label = cell.querySelector(".bx--table-header-label");
          const node = label?.firstChild as Text;
          const icon = [...cell.querySelectorAll("svg")].find((svg) =>
            svg.checkVisibility(),
          ) as SVGElement;
          const box = cell.getBoundingClientRect();
          const arrow = icon.getBoundingClientRect();
          const range = document.createRange();
          const broken = [...node.data.matchAll(/\S+/g)].filter(
            ({ index, 0: word }) => {
              range.setStart(node, index);
              range.setEnd(node, index + word.length);
              return range.getClientRects().length > 1;
            },
          );
          return {
            broken: broken.map(([word]) => word),
            // The icon keeps its place, 8px from an edge of the header.
            edge: Math.min(arrow.left - box.left, box.right - arrow.right),
          };
        }),
      );
    expect(headers).toHaveLength(9);
    for (const header of headers)
      expect(header).toEqual({ broken: [], edge: 8 });
  }
});
