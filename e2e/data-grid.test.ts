import assert from "node:assert/strict";
import AxeBuilder from "statius/axe";
import type { Locator, Page } from "statius/test";
import { getAXTree } from "./helpers/ax-tree";
import { expect, test } from "./helpers/host";

const BIG = "rows=10000&columns=50&frozenRows=1&frozenColumns=2&height=400";

const grid = (page: Page) => page.getByRole("grid", { name: "Sales" });
const cell = (page: Page, row: number, column: number) =>
  page.locator(`[role="gridcell"][data-row="${row}"][data-column="${column}"]`);
const state = async (page: Page) =>
  JSON.parse((await page.getByTestId("state").textContent()) ?? "{}");

/** Whether `inner` lies inside `outer`, to a pixel. */
async function inside(inner: Locator, outer: Locator) {
  const [a, b] = await Promise.all([inner.boundingBox(), outer.boundingBox()]);
  if (!a || !b) return false;
  return (
    a.x >= b.x - 1 &&
    a.y >= b.y - 1 &&
    a.x + a.width <= b.x + b.width + 1 &&
    a.y + a.height <= b.y + b.height + 1
  );
}

test.describe("DataGrid", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto(`/data-grid.html?${BIG}`);
    await cell(page, 3, 3).click();
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowRight");

    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
  });

  test("has no violations in Gray 100", async ({ page }) => {
    await page.goto("/data-grid.html?frozenRows=1&frozenColumns=1&theme=g100");
    await cell(page, 3, 3).click();
    await page.keyboard.press("Shift+ArrowDown");

    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
  });

  test("has no violations right to left", async ({ page }) => {
    await page.goto("/data-grid.html?frozenRows=1&frozenColumns=1&dir=rtl");
    await cell(page, 3, 3).click();
    await page.keyboard.press("Shift+ArrowDown");

    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
  });

  test("is one tab stop", async ({ page }) => {
    await page.goto("/data-grid.html");
    await page.getByTestId("before").focus();

    await page.keyboard.press("Tab");
    await expect(cell(page, 0, 0)).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Tab");
    // WebKit on macOS does not tab to buttons, so check the grid was left
    // rather than which control comes next.
    await expect(page.locator('[role="gridcell"]:focus')).toHaveCount(0);

    // Back in, Shift+Tab returns to the cell the grid left off at.
    await page.keyboard.press("Shift+Tab");
    await expect(cell(page, 1, 1)).toBeFocused();
  });

  test("leaves a press on a checkbox in a cell to the checkbox", async ({
    page,
  }) => {
    await page.goto("/data-grid.html?controls=1");
    const box = page.getByRole("checkbox", { name: "Approve row 2" });
    await cell(page, 2, 3).locator("label").click();
    await expect(box).toBeChecked();
    await cell(page, 2, 3).locator("label").click();
    await expect(box).not.toBeChecked();
  });

  test("stays one tab stop with links in cells, and Enter moves into one", async ({
    page,
  }) => {
    await page.goto("/data-grid.html?controls=1");
    const link = cell(page, 2, 1).getByRole("link");
    await expect(link).toHaveAttribute("tabindex", "-1");

    await page.getByTestId("before").focus();
    await page.keyboard.press("Tab");
    await expect(cell(page, 0, 0)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator('[role="grid"] :focus')).toHaveCount(0);

    // Rows painted by a scroll come out of the tab order too.
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Control+End");
    await expect(cell(page, 39, 1).getByRole("link")).toHaveAttribute(
      "tabindex",
      "-1",
    );

    await page.keyboard.press("Control+Home");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(cell(page, 2, 1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(link).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(cell(page, 2, 1)).toBeFocused();
  });

  test("shows the full value of cut-off text on hover", async ({ page }) => {
    await page.goto("/data-grid.html");
    const long = cell(page, 4, 1);
    const short = cell(page, 0, 1);

    await long.hover();
    await expect(long).toHaveAttribute(
      "title",
      "A value far too long for its column",
    );
    await short.hover();
    await expect(short).not.toHaveAttribute("title");
  });

  test("shows an empty value as a dash named None", async ({ page }) => {
    await page.goto("/data-grid.html");
    const empty = cell(page, 5, 1);

    await expect(empty).toHaveText("");
    expect(
      await empty
        .locator(".bx--data-grid__text")
        .evaluate((node) => getComputedStyle(node, "::before").content),
    ).toContain("—");
    const tree = await getAXTree(page);
    expect(await tree.query("gridcell", "None")).toHaveLength(1);
    await tree.dispose();
  });

  test("shows ### for a number that doesn't fit, never a shorter number", async ({
    page,
  }) => {
    await page.goto("/data-grid.html");
    const number = cell(page, 6, 3);

    await expect(number.locator("[aria-hidden]")).toHaveText("###");
    await expect(number).toHaveAccessibleName("128456789012");
    await number.hover();
    await expect(number).toHaveAttribute("title", "128456789012");
    await expect(cell(page, 6, 2)).toHaveText("602");
  });

  test("a column that grows fills the grid", async ({ page }) => {
    await page.goto("/data-grid.html?columns=4&grow=1");
    const ends = await cell(page, 0, 3).evaluate((node) => {
      const grid = node.closest('[role="grid"]') as HTMLElement;
      const left = grid.getBoundingClientRect().left;
      return [
        Math.round(node.getBoundingClientRect().right - left),
        grid.clientWidth,
      ];
    });

    expect(ends[0]).toBe(ends[1]);
  });

  test("keeps its rows after a fast scroll up", async ({ page }) => {
    await page.goto("/data-grid.html?rows=1000&height=400&format=1");
    const scroll = (top: number) =>
      grid(page).evaluate(
        (node, top) =>
          new Promise((done) => {
            node.scrollTop = top;
            requestAnimationFrame(() => requestAnimationFrame(done));
          }),
        top,
      );
    await scroll(16_000);
    await scroll(8_000);

    await expect(cell(page, 252, 1)).toHaveText("25201");
  });

  test("draws one line around a range", async ({ page }) => {
    await page.goto("/data-grid.html");
    await cell(page, 1, 1).click();
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("Shift+ArrowRight");

    // As wide as the cell with its border, so it meets the next one.
    const widths = await cell(page, 1, 2).evaluate((node) => [
      getComputedStyle(node, "::after").width,
      getComputedStyle(node).width,
    ]);
    expect(widths[0]).toBe(widths[1]);
  });

  test("is one tab stop with no rows, and says so", async ({ page }) => {
    await page.goto("/data-grid.html?rows=0");
    await page.getByTestId("before").focus();

    await page.keyboard.press("Tab");
    const empty = grid(page).getByRole("gridcell");
    await expect(empty).toBeFocused();
    await expect(empty).toHaveText("No rows");

    // The text starts where the first column's title does.
    const [title, text] = await Promise.all([
      grid(page)
        .getByRole("columnheader", { name: "Item" })
        .locator("span")
        .boundingBox(),
      empty.locator("span").boundingBox(),
    ]);
    if (!title || !text) throw new Error("grid is not painted");
    expect(Math.abs(title.x - text.x)).toBeLessThan(0.5);
  });

  test("paints a bounded window of 500,000 cells and counts all of them", async ({
    page,
  }) => {
    await page.goto(`/data-grid.html?${BIG}`);

    await expect(grid(page)).toHaveAttribute("aria-rowcount", "10001");
    await expect(grid(page)).toHaveAttribute("aria-colcount", "51");
    expect(await page.locator('[role="gridcell"]').count()).toBeLessThan(500);

    await cell(page, 0, 0).click();
    await page.keyboard.press("Control+End");
    await expect(cell(page, 9999, 49)).toBeFocused();

    // After a jump a third of the way across 10,000 rows, the window and the
    // indexes of what is painted follow, and the count does not change.
    await expect(cell(page, 9999, 49)).toHaveAttribute("aria-colindex", "51");
    await expect(page.getByRole("row").last()).toHaveAttribute(
      "aria-rowindex",
      "10001",
    );
    expect(await page.locator('[role="gridcell"]').count()).toBeLessThan(500);
    await expect(grid(page)).toHaveAttribute("aria-rowcount", "10001");
  });

  test("never hides the focused cell under the frozen rows or columns", async ({
    page,
  }) => {
    await page.goto(`/data-grid.html?${BIG}`);
    await cell(page, 5, 5).click();

    // The cell has to clear the row headers' right edge and the frozen
    // row's bottom edge, which a plain `focus()` would not.
    const clear = () =>
      page.evaluate(() => {
        const focused = document.querySelector('[role="gridcell"]:focus');
        const edge = document.querySelector(
          '[role="columnheader"].bx--data-grid__frozen--edge',
        );
        const frozenRow = document.querySelector('[aria-rowindex="2"]');
        const gridBox = document
          .querySelector('[role="grid"]')
          ?.getBoundingClientRect();
        if (!focused || !edge || !frozenRow || !gridBox) return false;
        const box = focused.getBoundingClientRect();
        return (
          box.left >= edge.getBoundingClientRect().right - 1 &&
          box.top >= frozenRow.getBoundingClientRect().bottom - 1 &&
          box.right <= gridBox.right + 1 &&
          box.bottom <= gridBox.bottom + 1
        );
      });

    for (const key of [
      "PageDown",
      "PageDown",
      "ArrowRight",
      "ArrowRight",
      "ArrowRight",
      "ArrowRight",
      "ArrowRight",
      "ArrowRight",
      "Alt+PageDown",
      "ArrowUp",
      "ArrowLeft",
      "PageUp",
    ]) {
      // biome-ignore lint/performance/noAwaitInLoops: one key at a time
      await page.keyboard.press(key);
      expect(await clear(), `after ${key}`).toBe(true);
    }
  });

  test("goes back to the start for a frozen cell", async ({ page }) => {
    await page.goto(`/data-grid.html?${BIG}`);
    await cell(page, 0, 0).click();
    await page.keyboard.press("Control+End");
    await expect(cell(page, 9999, 49)).toBeFocused();

    await page.keyboard.press("Control+Home");

    await expect(cell(page, 0, 0)).toBeFocused();
    expect(
      await grid(page).evaluate((node) => [node.scrollTop, node.scrollLeft]),
    ).toEqual([0, 0]);
  });

  test("selects with the keyboard and the pointer", async ({ page }) => {
    await page.goto("/data-grid.html");
    await cell(page, 1, 1).click();
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowRight");

    expect((await state(page)).selection).toEqual({
      startRow: 1,
      startColumn: 1,
      endRow: 2,
      endColumn: 2,
    });
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(4);
    await expect(
      page.getByRole("status").filter({ hasText: "selected" }),
    ).toHaveText("2 rows by 2 columns selected");

    const from = await cell(page, 2, 2).boundingBox();
    const to = await cell(page, 5, 4).boundingBox();
    if (!from || !to) throw new Error("cells are not painted");
    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(to.x + 10, to.y + 10, { steps: 6 });
    await page.mouse.up();

    expect((await state(page)).selection).toEqual({
      startRow: 2,
      startColumn: 2,
      endRow: 5,
      endColumn: 4,
    });
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(12);
    await expect(cell(page, 2, 2)).toBeFocused();
  });

  test("scrolls while a drag is held past the edge", async ({ page }) => {
    await page.goto(`/data-grid.html?${BIG}`);
    const box = await grid(page).boundingBox();
    const from = await cell(page, 3, 3).boundingBox();
    if (!box || !from) throw new Error("grid is not painted");

    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 40, {
      steps: 4,
    });
    await expect
      .poll(async () => (await state(page)).selection?.endRow ?? 0)
      .toBeGreaterThan(30);
    await page.mouse.up();
  });

  test("a drag over the frozen rows and columns scrolls nothing back", async ({
    page,
  }) => {
    await page.goto(`/data-grid.html?${BIG}`);
    const place = () =>
      grid(page).evaluate((node) => [node.scrollLeft, node.scrollTop]);
    await grid(page).evaluate((node) => node.scrollTo(800, 800));
    await expect.poll(place).toEqual([800, 800]);

    for (const [row, column] of [
      [30, 0],
      [0, 10],
    ]) {
      const from = await cell(page, row, column).boundingBox();
      assert(from);
      await page.mouse.move(from.x + 10, from.y + 10);
      await page.mouse.down();
      await page.mouse.move(from.x + 14, from.y + 14, { steps: 4 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await page.mouse.up();
      expect(await place()).toEqual([800, 800]);
    }
  });

  test("a finger scrolls without losing the selection, and a tap moves", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      hasTouch: true,
      viewport: { width: 800, height: 600 },
    });
    const page = await context.newPage();
    await page.goto(`/data-grid.html?${BIG}`);
    await cell(page, 3, 3).click();
    await page.keyboard.press("Shift+ArrowDown");
    const before = await state(page);
    expect(before.selection).not.toBeNull();

    const client = await context.newCDPSession(page);
    const touch = (type: string, y: number) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: 500, y }],
      });
    await touch("touchStart", 320);
    for (const y of [300, 270, 240, 200]) await touch("touchMove", y);
    await touch("touchEnd", 0);
    await expect
      .poll(() => grid(page).evaluate((el) => el.scrollTop))
      .toBeGreaterThan(50);
    expect(await state(page)).toEqual(before);

    // A tap while the grid still glides only stops it, so tap again.
    await expect(async () => {
      await touch("touchStart", 200);
      await touch("touchEnd", 0);
      expect((await state(page)).selection).toBeNull();
    }).toPass({ timeout: 5000 });
    expect((await state(page)).activeCell).not.toEqual(before.activeCell);
    await context.close();
  });

  test("selects a column, a row and everything from the headers and keys", async ({
    page,
  }) => {
    await page.goto("/data-grid.html");
    await cell(page, 4, 2).click();

    await grid(page).getByRole("columnheader", { name: "Column 3" }).click();
    expect((await state(page)).selection).toEqual({
      startRow: 0,
      startColumn: 3,
      endRow: 39,
      endColumn: 3,
    });

    await grid(page).getByRole("rowheader", { name: "7", exact: true }).click();
    expect((await state(page)).selection).toEqual({
      startRow: 6,
      startColumn: 0,
      endRow: 6,
      endColumn: 11,
    });

    await page.keyboard.press("ControlOrMeta+A");
    expect((await state(page)).selection).toEqual({
      startRow: 0,
      startColumn: 0,
      endRow: 39,
      endColumn: 11,
    });
  });

  test("swaps the horizontal arrows right to left and keeps the frozen column at the start", async ({
    page,
  }) => {
    await page.goto(`/data-grid.html?${BIG}&dir=rtl`);
    await cell(page, 0, 3).click();

    await page.keyboard.press("ArrowLeft");
    await expect(cell(page, 0, 4)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(cell(page, 0, 2)).toBeFocused();

    const box = await grid(page).boundingBox();
    const frozen = await cell(page, 0, 0).boundingBox();
    const rowHeader = await grid(page)
      .getByRole("rowheader")
      .first()
      .boundingBox();
    if (!box || !frozen || !rowHeader) throw new Error("grid is not painted");
    // The row headers sit at the right edge, where an RTL page starts, and
    // frozen column 0 is next to them.
    expect(
      Math.abs(box.x + box.width - (rowHeader.x + rowHeader.width)),
    ).toBeLessThan(20);
    expect(Math.abs(rowHeader.x - (frozen.x + frozen.width))).toBeLessThan(2);

    await page.keyboard.press("Control+End");
    await expect(cell(page, 9999, 49)).toBeFocused();
    expect(await inside(cell(page, 9999, 49), grid(page))).toBe(true);
    // Scrolled to the far end, the frozen column has not moved.
    const stuck = await cell(page, 9999, 0).boundingBox();
    if (!stuck) throw new Error("frozen cell is not painted");
    expect(Math.abs(stuck.x - frozen.x)).toBeLessThan(2);
  });

  test("keeps signed numbers and fractions in order right to left", async ({
    page,
  }) => {
    await page.goto("/data-grid.html?dir=rtl");

    // The x of each character, in the order they are written.
    const xs = (row: number, column: number) =>
      cell(page, row, column).evaluate((node) => {
        const text = node.querySelector(".bx--data-grid__text")?.firstChild;
        if (!text?.textContent) return [];
        const range = document.createRange();
        return [...text.textContent].map((_, i) => {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          return range.getBoundingClientRect().left;
        });
      });

    const signed = await xs(3, 1);
    expect(signed).toHaveLength(4);
    expect(signed).toEqual([...signed].sort((a, b) => a - b));
    const fraction = await xs(3, 2);
    expect(fraction).toHaveLength(5);
    expect(fraction).toEqual([...fraction].sort((a, b) => a - b));
  });

  test("keeps the selection visible in forced colors", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/data-grid.html?frozenColumns=1");
    await cell(page, 2, 2).click();
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowRight");

    const edge = await cell(page, 2, 2).evaluate((node) => {
      const probe = document.createElement("span");
      probe.style.color = "Highlight";
      document.body.append(probe);
      const highlight = getComputedStyle(probe).color;
      probe.remove();
      const after = getComputedStyle(node, "::after");
      return {
        highlight,
        top: after.borderTopColor,
        topWidth: after.borderTopWidth,
        start: after.borderLeftColor,
        startWidth: after.borderLeftWidth,
        bottomWidth: after.borderBottomWidth,
      };
    });

    expect(edge.top).toBe(edge.highlight);
    expect(edge.topWidth).toBe("2px");
    expect(edge.start).toBe(edge.highlight);
    expect(edge.startWidth).toBe("2px");
    // An inner edge draws nothing.
    expect(edge.bottomWidth).toBe("0px");
    // A frozen edge stays thinner than the selection, so it does not read
    // as one more side of the rectangle.
    expect(
      await cell(page, 2, 0).evaluate(
        (node) => getComputedStyle(node).borderRightWidth,
      ),
    ).toBe("1px");
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(4);

    const header = await grid(page)
      .getByRole("columnheader", { name: "Column 2" })
      .evaluate((node) => {
        const probe = document.createElement("span");
        probe.style.backgroundColor = "Highlight";
        document.body.append(probe);
        const highlight = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { highlight, color: getComputedStyle(node).backgroundColor };
      });
    expect(header.color).toBe(header.highlight);
  });

  test.describe("clipboard", () => {
    test.beforeEach(({ browserName }) => {
      test.skip(
        browserName !== "chromium",
        "Only Chromium grants clipboard permissions",
      );
    });

    test.beforeEach(async ({ context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    });

    test("copies the selection as TSV and HTML", async ({ page }) => {
      await page.goto("/data-grid.html");
      await cell(page, 1, 0).click();
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowDown");

      // Row 1 holds a quote, a tab and a line break.
      const { text, html } = await cell(page, 1, 0).evaluate((node) => {
        const data = new DataTransfer();
        node.dispatchEvent(
          new ClipboardEvent("copy", {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          }),
        );
        return {
          text: data.getData("text/plain"),
          html: data.getData("text/html"),
        };
      });
      expect(text).toBe(
        'Item 2\t"He said ""hi"""\t"two\nlines"\nItem 3\t"a\tb"\t202',
      );
      expect(html).toContain("<td>Item 2</td>");
      expect(html).toContain("<td>He said &quot;hi&quot;</td>");
      await expect(page.getByRole("status")).toHaveText(
        "Copied 2 rows by 3 columns",
      );
    });

    test("hands a pasted matrix to the consumer, which writes the values", async ({
      page,
    }) => {
      await page.goto("/data-grid.html");
      await page.evaluate(() => navigator.clipboard.writeText("x\ty\n1\t2"));
      await cell(page, 5, 4).click();

      await page.keyboard.press("ControlOrMeta+V");

      expect(
        JSON.parse((await page.getByTestId("paste-log").textContent()) ?? ""),
      ).toEqual({
        matrix: [
          ["x", "y"],
          ["1", "2"],
        ],
        range: { startRow: 5, startColumn: 4, endRow: 6, endColumn: 5 },
        truncated: false,
      });
      await expect(cell(page, 5, 4)).toHaveText("x");
      await expect(cell(page, 6, 5)).toHaveText("2");
      expect((await state(page)).selection).toEqual({
        startRow: 5,
        startColumn: 4,
        endRow: 6,
        endColumn: 5,
      });
    });

    test("leaves the cells and the selection alone when the consumer cancels", async ({
      page,
    }) => {
      await page.goto("/data-grid.html");
      await page.evaluate(() => navigator.clipboard.writeText("x\ty"));
      await page.getByTestId("cancel-paste").check();
      await cell(page, 5, 4).click();

      await page.keyboard.press("ControlOrMeta+V");

      await expect(page.getByTestId("paste-log")).not.toBeEmpty();
      await expect(cell(page, 5, 4)).toHaveText("504");
      expect((await state(page)).selection).toBeNull();
    });
  });

  test.describe("typing in cells", () => {
    const EDIT = "edit=1&footer=1&rows=60&height=300";
    const editor = (page: Page) => page.getByRole("grid").getByRole("textbox");

    test("keeps the number where it was when a cell opens", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${EDIT}`);
      await cell(page, 1, 3).click();
      const text = await cell(page, 1, 3)
        .locator(".bx--data-grid__text")
        .boundingBox();
      await page.keyboard.press("F2");
      const input = await editor(page).evaluate((node) => {
        const box = node.getBoundingClientRect();
        const { paddingRight, textAlign } = getComputedStyle(node);
        return {
          textAlign,
          end: box.right - Number.parseFloat(paddingRight),
          middle: box.y + box.height / 2,
        };
      });

      expect(input.textAlign).toBe("end");
      expect(input.end).toBeCloseTo((text?.x ?? 0) + (text?.width ?? 0), 0);
      expect(input.middle).toBeCloseTo(
        (text?.y ?? 0) + (text?.height ?? 0) / 2,
        0,
      );
    });

    test("saves what was typed when another cell is pressed", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${EDIT}`);
      await cell(page, 1, 2).dblclick();
      await editor(page).fill("4321");
      await cell(page, 3, 3).click();

      await expect(cell(page, 1, 2)).toHaveText("4321");
      await expect(cell(page, 3, 3)).toBeFocused();
    });

    test("holds the focus while the text can't be used", async ({ page }) => {
      await page.goto(`/data-grid.html?${EDIT}`);
      await cell(page, 1, 2).dblclick();
      await editor(page).fill("soon");
      await cell(page, 3, 3).click();

      await expect(editor(page)).toBeFocused();
      const results = await new AxeBuilder({ page }).include("#app").analyze();
      expect(results.violations).toEqual([]);
    });

    test("never leaves the active cell under the footer row", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${EDIT}`);
      const footer = page.locator(".bx--data-grid__row--footer");
      await cell(page, 0, 1).click();
      for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowDown");

      await expect(cell(page, 15, 1)).toBeFocused();
      const [a, b, pane] = await Promise.all([
        cell(page, 15, 1).boundingBox(),
        footer.boundingBox(),
        grid(page).boundingBox(),
      ]);
      assert(a && b && pane);
      expect(a.y + a.height).toBeLessThanOrEqual(b.y + 1);
      expect(b.y + b.height).toBeLessThanOrEqual(pane.y + pane.height + 1);

      await page.keyboard.press("Control+End");
      await expect(cell(page, 59, 1)).toHaveCount(1);
      const last = await grid(page).evaluate((node) => {
        const cells = node.querySelectorAll('[data-row="59"]');
        const bottom = node.querySelector(".bx--data-grid__row--footer");
        return (
          cells[0].getBoundingClientRect().bottom -
          (bottom?.getBoundingClientRect().top ?? 0)
        );
      });
      expect(Math.abs(last)).toBeLessThanOrEqual(1);
    });
  });

  test.describe("column groups and sorting", () => {
    const HEADERS = "groups=1&sort=1&frozenRows=1&frozenColumns=1&rows=60";

    test("has no violations", async ({ page }) => {
      await page.goto(`/data-grid.html?${HEADERS}`);
      await cell(page, 0, 2).click();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("button", { name: "Sort by Column 2" }),
      ).toBeFocused();

      const results = await new AxeBuilder({ page }).include("#app").analyze();
      expect(results.violations).toEqual([]);
    });

    test("covers the rows and the frozen edge while both ways scroll", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${HEADERS}`);
      await grid(page).evaluate((node) => node.scrollTo(130, 100));
      const heading = page
        .locator(".bx--data-grid__header--group")
        .filter({ hasText: "Group 1" });

      // The name stops beside the frozen column, and the frozen header
      // covers both rows.
      await expect
        .poll(() =>
          heading.evaluate((node) => {
            const name = node.querySelector("span")?.getBoundingClientRect();
            const frozen = document
              .querySelector('[role="gridcell"][data-column="0"]')
              ?.getBoundingClientRect();
            return Math.round((name?.left ?? 0) - (frozen?.right ?? 0));
          }),
        )
        .toBe(16);
      const covered = await page.evaluate(() => {
        const node = document.querySelector('[role="grid"]');
        const box = node?.getBoundingClientRect();
        if (!box) return null;
        return [16, 48].map((y) =>
          document
            .elementFromPoint(box.left + 100, box.top + y)
            ?.closest('[role="columnheader"]')
            ?.getAttribute("aria-label"),
        );
      });
      expect(covered).toEqual(["Item", "Item"]);
    });

    test("keeps the active cell clear of two header rows", async ({ page }) => {
      await page.goto(`/data-grid.html?${HEADERS}`);
      await cell(page, 5, 2).click();
      await page.keyboard.press("Control+End");
      for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowUp");

      await expect(cell(page, 29, 11)).toBeFocused();
      const gap = await cell(page, 29, 11).evaluate((node) => {
        const frozen = document.querySelector('[data-row="0"]');
        return (
          node.getBoundingClientRect().top -
          (frozen?.getBoundingClientRect().bottom ?? 0)
        );
      });
      expect(Math.abs(gap)).toBeLessThanOrEqual(1);
    });
  });

  test("the summary drops what is selected before it cuts a figure", async ({
    page,
  }) => {
    await page.goto("/data-grid.html?summary=1");
    await cell(page, 8, 4).click();
    await page.keyboard.press("Shift+ArrowDown");
    const bar = page.getByRole("group", { name: "Selection summary" });
    await expect(bar).toContainText("2 rows by 1 column");
    await expect(bar).toContainText("1,708");

    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);

    await page.setViewportSize({ width: 360, height: 600 });
    await expect(bar.locator("span")).toBeHidden();
    await expect(bar).toContainText("1,708");
    expect(
      await bar.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
  });

  test("moves nothing when rows arrive, and skips the pages a drag passes", async ({
    page,
  }) => {
    await page.goto("/data-grid.html?rows=20000&source=300");
    await expect(cell(page, 0, 0)).toHaveText("Item 1");

    // One frame per step: a trip to the browser for each can outlast the
    // time that the source waits.
    await grid(page).evaluate(async (node) => {
      for (const row of [3000, 9000, 15000]) {
        node.scrollTo(0, row * 32);
        await new Promise(requestAnimationFrame);
      }
    });
    const target = cell(page, 15001, 2);
    await expect(target).toHaveText("Loading");
    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
    const before = await target.boundingBox();

    await expect(target).toHaveText("1500102");
    expect(await target.boundingBox()).toEqual(before);
    // The first page, then only those around row 15,000.
    const asked = await page.evaluate(
      () => (window as unknown as { requests: number[] }).requests,
    );
    expect(asked[0]).toBe(0);
    expect(asked.slice(1).every((start) => start >= 14900)).toBe(true);
  });

  test.describe("more rows than a browser can lay out", () => {
    // 64 million px of rows. Chrome stops at 33.5 million.
    const LONG = "rows=2000000&source=20&frozenRows=1&footer=1";

    /** The first row under the frozen one, and how far it is cut. */
    const topRow = (page: Page) =>
      grid(page).evaluate((node) => {
        const edge = node
          .querySelector('[data-row="0"]')
          ?.getBoundingClientRect().bottom;
        const cells = [...node.querySelectorAll("[data-row]")];
        const tops = cells.flatMap((cell) => {
          const row = Number(cell.getAttribute("data-row"));
          const { top, bottom } = cell.getBoundingClientRect();
          return row > 0 && bottom > (edge ?? 0)
            ? [row + ((edge ?? 0) - top) / 32]
            : [];
        });
        // Between a scroll and the next paint there may be none.
        return tops.length > 0 ? Math.min(...tops) : 0;
      });

    test("reaches the last row, and a drag halfway shows the middle", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${LONG}`);
      await cell(page, 1, 0).click();
      await page.keyboard.press("Control+End");
      const last = cell(page, 1999999, 11);
      await expect(last).toBeFocused();
      await expect(last).toHaveText("199999911");
      const footer = page.locator(".bx--data-grid__row--footer");
      const [a, b] = await Promise.all([
        last.boundingBox(),
        footer.boundingBox(),
      ]);
      assert(a && b);
      expect(Math.abs(a.y + a.height - b.y)).toBeLessThanOrEqual(1);

      await page.keyboard.press("ArrowUp");
      await expect(cell(page, 1999998, 11)).toBeFocused();

      await grid(page).evaluate((node) => {
        node.scrollTop = (node.scrollHeight - node.clientHeight) / 2;
      });
      await expect
        .poll(async () => Math.abs((await topRow(page)) - 1000000))
        .toBeLessThan(10);
    });

    test("moves by as much as the wheel does, and stays when it stops", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${LONG}`);
      await cell(page, 1, 0).click();
      await grid(page).evaluate((node) => {
        node.scrollTop = 5_000_000;
      });
      await expect.poll(() => topRow(page)).toBeGreaterThan(600000);
      const before = await topRow(page);
      await cell(page, Math.ceil(before) + 2, 1).hover();

      await page.mouse.wheel(0, 320);
      await expect.poll(() => topRow(page)).toBeCloseTo(before + 10, 1);
      const pane = () => grid(page).evaluate((node) => node.scrollTop);
      const moved = await pane();
      // The scrollbar goes back to where the rows are.
      await expect.poll(pane).toBeLessThan(5_000_100);
      expect(await topRow(page)).toBeCloseTo(before + 10, 1);
      expect(moved).toBeGreaterThan(5_000_000);
    });

    test("gets back to the first row with the wheel", async ({ page }) => {
      await page.goto(`/data-grid.html?${LONG}`);
      await cell(page, 3, 1).hover();
      await page.mouse.wheel(0, 480);
      await expect.poll(() => topRow(page)).toBeCloseTo(16, 1);
      // Longer than the pause after which the scrollbar goes to the rows.
      await page.waitForTimeout(300);
      await page.mouse.wheel(0, -480);
      await expect.poll(() => topRow(page)).toBeCloseTo(1, 1);
    });
  });

  test.describe("column widths", () => {
    const RESIZE = "resize=1&sort=1&frozenColumns=1&rows=8";
    const handle = (page: Page, column: number) =>
      page.getByRole("separator", { name: `Resize Column ${column}` });

    test("fits a cut number and its total on a double click", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${RESIZE}&footer=1`);
      const cut = cell(page, 6, 3);
      const total = page.locator(
        '.bx--data-grid__row--footer > [aria-colindex="5"]',
      );
      await expect(cut).toContainText("###");
      await expect(total).toContainText("###");

      await handle(page, 3).dblclick();
      await expect(cut).toHaveText("128456789012");
      await expect(total).not.toContainText("###");
      const spare = await total.evaluate((node) => {
        const text = node.querySelector(".bx--data-grid__text");
        if (!text) return null;
        // Beside its padding and border.
        return (
          node.getBoundingClientRect().width -
          33 -
          text.getBoundingClientRect().width
        );
      });
      expect(spare).toBeGreaterThanOrEqual(0);
      expect(spare).toBeLessThan(8);
    });

    test("fits the name with its sort button when that is longer", async ({
      page,
    }) => {
      await page.goto(`/data-grid.html?${RESIZE}`);
      await cell(page, 0, 4).click();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await expect(handle(page, 4)).toBeFocused();
      await page.keyboard.press("Home");
      await page.keyboard.press("Enter");

      const name = page
        .locator(".bx--data-grid__header--column .bx--data-grid__text")
        .filter({ hasText: "Column 4" });
      expect(
        await name.evaluate((node) => node.scrollWidth - node.clientWidth),
      ).toBe(0);
      const results = await new AxeBuilder({ page }).include("#app").analyze();
      expect(results.violations).toEqual([]);
    });

    test("slides a handle under the frozen column", async ({ page }) => {
      await page.goto(`/data-grid.html?${RESIZE}`);
      await grid(page).evaluate((node) => node.scrollTo(60, 0));
      await expect
        .poll(() =>
          page.evaluate(() => {
            const box = document
              .querySelector('[data-resize="1"]')
              ?.getBoundingClientRect();
            return box
              ? document
                  .elementFromPoint(box.x + 4, box.y + 10)
                  ?.getAttribute("data-resize")
              : null;
          }),
        )
        .toBe("1");
      await grid(page).evaluate((node) => node.scrollTo(180, 0));
      await expect
        .poll(() =>
          page.evaluate(() => {
            const box = document
              .querySelector('[data-resize="1"]')
              ?.getBoundingClientRect();
            return box
              ? document
                  .elementFromPoint(box.x + 4, box.y + 10)
                  ?.closest('[role="columnheader"]')
                  ?.getAttribute("aria-label")
              : "gone";
          }),
        )
        .toBe("Item");
    });
  });
});
