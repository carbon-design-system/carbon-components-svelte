import { pixels } from "plautus";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";

// A collapsed expandable ToolbarSearch is a 32px square in a small
// toolbar. Beside a persistent search that asks for the full width, it
// shrank below its magnifier, which then ran past the page edge.
test("a collapsed toolbar search keeps the page from scrolling sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/data-table-variants.html");
  const read = await page.evaluate(() => {
    const search = document.querySelector(
      "[data-testid=toolbar] .bx--table-toolbar--small .bx--toolbar-search-container-disabled",
    );
    const icon = search?.querySelector(".bx--search-magnifier-icon");
    const { scrollWidth, clientWidth } = document.documentElement;
    return {
      searchWidth: search?.getBoundingClientRect().width,
      iconRight: icon?.getBoundingClientRect().right,
      scrollWidth,
      clientWidth,
    };
  });
  expect.soft(read.searchWidth, "search width").toBe(32);
  expect.soft(read.iconRight, "magnifier right").toBe(read.clientWidth);
  expect.soft(read.scrollWidth, "page scrollWidth").toBe(read.clientWidth);
});

test("an expandable table draws one even line under every row", async ({
  page,
}) => {
  await page.goto("/data-table-variants.html");
  // Its first row is expanded and the other three are collapsed.
  const table = page.locator("[data-testid=expandable] table").first();
  await table.scrollIntoViewIfNeeded();
  const { box, bottoms, line } = await table.evaluate((node) => {
    // The next table's header has the line's color.
    const container = node.closest<HTMLElement>(".bx--data-table-container");
    if (container) container.style.marginBottom = "16px";
    const { x, y, width, height } = node.getBoundingClientRect();
    const probe = document.createElement("div");
    probe.style.color = "var(--cds-border-subtle)";
    node.parentElement?.append(probe);
    const line = getComputedStyle(probe).color;
    probe.remove();
    return {
      box: { x, y, width, height },
      line,
      bottoms: [...node.querySelectorAll("tr[data-parent-row]")]
        .slice(1)
        .map((row) => row.getBoundingClientRect().bottom - y),
    };
  });
  expect(bottoms).toHaveLength(3);
  // Three extra pixels show anything drawn past the table's edge.
  const image = await pixels(
    await page.screenshot({ clip: { ...box, height: box.height + 3 } }),
  );
  const linesAt = (x: number, bottom: number) =>
    [-3, -2, -1, 0, 1, 2].filter(
      (dy) => image.at(x, Math.round(bottom) + dy) === line,
    ).length;
  for (const [i, bottom] of bottoms.entries()) {
    expect.soft(linesAt(4, bottom), `row ${i + 2}, start`).toBe(1);
    expect.soft(linesAt(100, bottom), `row ${i + 2}, middle`).toBe(1);
  }
});

test("marks a highlighted row in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/data-table-variants.html");
  const row = page.locator(".bx--data-table--highlighted-row").first();
  const { bar, canvas } = await row
    .locator("td")
    .first()
    .evaluate((cell) => {
      const { width, backgroundColor, content } = getComputedStyle(
        cell,
        "::after",
      );
      return {
        bar: { width, backgroundColor, content },
        canvas: getComputedStyle(document.body).backgroundColor,
      };
    });
  expect(bar).toMatchObject({ width: "3px", content: '""' });
  expect(bar.backgroundColor).not.toBe(canvas);
});

test("keeps checked row links and highlighted fill readable in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/data-table-variants.html");
  const section = page.locator("[data-testid=highlighted]");
  const tables = section.locator("table");
  const result = await tables.nth(2).evaluate((table) => {
    const rows = [...table.querySelectorAll("tbody tr")];
    const checkedCell = rows[0]?.querySelector("td:nth-child(2)");
    const checkedLink = checkedCell?.querySelector("a");
    const bothFirstCell = rows[1]?.querySelector("td:first-child");
    const bothCell = rows[1]?.querySelector("td:nth-child(2)");
    const bothLink = bothCell?.querySelector("a");
    if (
      !checkedCell ||
      !checkedLink ||
      !bothFirstCell ||
      !bothCell ||
      !bothLink
    ) {
      throw new Error("Expected checked and highlighted rows with links");
    }
    const checkedStyle = getComputedStyle(checkedCell);
    const checkedLinkStyle = getComputedStyle(checkedLink);
    const bothStyle = getComputedStyle(bothCell);
    const bothLinkStyle = getComputedStyle(bothLink);
    const barStyle = getComputedStyle(bothFirstCell, "::after");
    return {
      checkedBg: checkedStyle.backgroundColor,
      checkedColor: checkedStyle.color,
      checkedLinkColor: checkedLinkStyle.color,
      checkedLinkUnderline: checkedLinkStyle.textDecorationLine,
      bothBg: bothStyle.backgroundColor,
      bothColor: bothStyle.color,
      bothLinkColor: bothLinkStyle.color,
      bothLinkUnderline: bothLinkStyle.textDecorationLine,
      barWidth: barStyle.width,
      barContent: barStyle.content,
      barBg: barStyle.backgroundColor,
    };
  });

  expect(result.checkedLinkColor).toBe(result.checkedColor);
  expect(result.checkedLinkUnderline).toContain("underline");
  expect(result.bothBg).toBe(result.checkedBg);
  expect(result.bothColor).toBe(result.checkedColor);
  expect(result.bothLinkColor).toBe(result.checkedColor);
  expect(result.bothLinkUnderline).toContain("underline");
  expect(result.barWidth).toBe("3px");
  expect(result.barContent).toBe('""');
  expect(result.barBg).toBe(result.checkedColor);
});

test("fills a checked zebra or expandable row in forced colors, also on hover", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/data-table-variants.html");
  const expected = {
    fills: [await cssColor(page, "Highlight")],
    link: await cssColor(page, "HighlightText"),
  };
  const links = page
    .getByTestId("checked-links")
    .locator(".bx--data-table--selected td:last-child a");
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const colors = () =>
      link.evaluate((link) => ({
        fills: [
          ...new Set(
            [...(link.closest("tr") as Element).children].map(
              (cell) => getComputedStyle(cell).backgroundColor,
            ),
          ),
        ],
        link: getComputedStyle(link).color,
      }));
    expect(await colors()).toEqual(expected);
    await link.hover();
    expect(await colors()).toEqual(expected);
  }
});
