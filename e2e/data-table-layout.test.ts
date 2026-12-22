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

test("a sortable tall header is as high as a tall row", async ({ page }) => {
  const rows = page.getByTestId("tall-sort").locator("tr");
  const [header, , row] = await rows.evaluateAll((trs) =>
    trs.map((tr) => Math.floor(tr.getBoundingClientRect().height)),
  );
  expect(header).toBe(row);
});
