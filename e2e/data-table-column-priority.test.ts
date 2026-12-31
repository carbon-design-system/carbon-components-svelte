import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const LEAVING = ["Last copy", "Reads", "Size"];

/** The table's column names, and whether it scrolls sideways. */
const read = () => {
  const table = document.querySelector("table") as HTMLElement;
  const scroller = table.parentElement as HTMLElement;
  return {
    names: [...table.querySelectorAll("th[scope='col'][id]")]
      .map((th) => th.textContent?.trim() ?? "")
      .filter((name) =>
        ["Volume", "Used", "Size", "Reads", "Last copy"].includes(name),
      ),
    scrolls: scroller.scrollWidth - scroller.clientWidth > 1,
    lines: Math.max(
      ...[...table.querySelectorAll("tr[data-row] td[headers]")].map((td) => {
        const range = document.createRange();
        range.selectNodeContents(td);
        return new Set(
          [...range.getClientRects()].map((rect) => Math.round(rect.top)),
        ).size;
      }),
    ),
  };
};

for (const query of [
  "",
  "select",
  "sticky",
  "fixed",
  "column=40%",
  "group",
  "open",
]) {
  test(`the highest priority leaves first, before text wraps (${query || "basic"})`, async ({
    page,
  }) => {
    const counts: number[] = [];
    for (const width of [420, 560, 680, 960]) {
      await page.goto(
        `/data-table-column-priority.html?width=${width}&${query}`,
      );
      await expect(page.locator("tr[data-row]")).toHaveCount(3);
      const { names, scrolls, lines } = await page.evaluate(read);
      expect(scrolls).toBe(false);
      expect(names.slice(0, 2)).toEqual(["Volume", "Used"]);
      const left = LEAVING.filter((name) => !names.includes(name));
      expect(left).toEqual(LEAVING.slice(0, left.length));
      // The two widths that the page sets itself can still be too narrow.
      if (left.length < 3 && query !== "fixed" && query !== "column=40%") {
        expect(lines).toBe(1);
      }
      counts.push(left.length);
    }
    expect(counts[0]).toBeGreaterThan(0);
    expect(counts.at(-1)).toBe(0);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });
}

test("columns follow the table's width, and the event names them", async ({
  page,
}) => {
  await page.goto("/data-table-column-priority.html?width=960");
  await expect(page.locator("output")).toHaveText("");
  await page.getByRole("button", { name: "Narrow" }).click();
  await expect(page.locator("output")).toHaveText("reads,copied");
  await page.getByRole("button", { name: "Widen" }).click();
  await expect(page.locator("output")).toHaveText("reads,copied |");
  await expect(
    page.getByRole("columnheader", { name: "Last copy" }),
  ).toBeVisible();
});

test("a search under a sticky header keeps the columns that have room", async ({
  page,
}) => {
  await page.goto("/data-table-column-priority.html?width=960&toolbar&sticky");
  const before = await page.evaluate(read);
  await page.getByRole("searchbox").fill("ledger");
  await expect(page.locator("tr[data-row]")).toHaveCount(1);
  await page.getByRole("searchbox").fill("");
  await expect(page.locator("tr[data-row]")).toHaveCount(3);
  const { names } = await page.evaluate(read);
  expect(names).toEqual(before.names);
});

test("columns leave when the content gets wider", async ({ page }) => {
  await page.goto("/data-table-column-priority.html?width=680");
  const before = await page.evaluate(read);
  await page.getByRole("button", { name: "Longer text" }).click();
  await expect(page.getByText("61% of the quota")).toBeVisible();
  const after = await page.evaluate(read);
  expect(after.names.length).toBeLessThan(before.names.length);
  expect(after.scrolls).toBe(false);
});

test("an expanded row shows the values that left", async ({ page }) => {
  await page.goto("/data-table-column-priority.html?width=420&open");
  const values = page.locator("tr[data-child-row] dl");
  await expect(values).toContainText("Last copy");
  await expect(values).toContainText("Yesterday, 23:45");
  await expect(values).not.toContainText("Volume");
  await parity(page).toHold("axe", { include: "#app" });
});

test("a column's own width counts, past the limit for text", async ({
  page,
}) => {
  await page.goto("/data-table-column-priority.html?width=680");
  const natural = await page.evaluate(read);
  await page.goto("/data-table-column-priority.html?width=680&column=320px");
  const sized = await page.evaluate(read);
  expect(sized.names.length).toBeLessThan(natural.names.length);
  await expect(
    page.getByRole("columnheader", { name: "Volume" }),
  ).toHaveJSProperty("offsetWidth", 320);
});
