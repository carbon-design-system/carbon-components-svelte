import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const style = (locator: Locator) =>
  locator.first().evaluate((element) => {
    const { backgroundColor, borderBottomWidth, borderRadius, color, fill } =
      getComputedStyle(element);
    return { backgroundColor, borderBottomWidth, borderRadius, color, fill };
  });

const CLEAR = "rgba(0, 0, 0, 0)";
const TEXT = "rgb(244, 244, 244)";
const QUIET = "rgb(198, 198, 198)";

test.describe("--ccs-header-*, -tab-*, -switcher-* and -table-* tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
  });

  test("color the header, but not the menu that opens from it", async ({
    page,
  }) => {
    await page.goto("/navigation-tokens.html");
    const bar = page.locator(".bx--header__menu-bar > li > a");
    expect(await style(bar.first())).toMatchObject({
      backgroundColor: CLEAR,
      color: TEXT,
    });
    expect((await style(bar.nth(1))).color).toBe(QUIET);
    const icon = page.locator(".bx--header__global button svg");
    await page.locator(".bx--header__global button").hover();
    await expect(page.locator(".bx--header__global button")).toHaveCSS(
      "background-color",
      "rgb(57, 57, 57)",
    );
    expect((await style(icon)).fill).toBe(TEXT);

    await expect(page.locator(".bx--header")).toHaveCSS(
      "border-bottom-color",
      "rgb(57, 57, 57)",
    );

    const title = page.locator(".bx--header__menu-title");
    for (const part of [title, page.locator(".bx--header__menu a")]) {
      expect([TEXT, QUIET]).not.toContain((await style(part)).color);
    }
  });

  test("fill the open tab in place of its line", async ({ page }) => {
    await page.goto("/navigation-tokens.html");
    for (const size of [".bx--tabs", ".bx--layout--size-sm"]) {
      const links = page.locator(`${size} .bx--tabs__nav-link`);
      const open = await style(links.first());
      expect(open.backgroundColor, size).not.toBe(CLEAR);
      expect(open.borderRadius, size).toBe("20px");
      for (const link of [links.first(), links.nth(1)]) {
        expect((await style(link)).borderBottomWidth, size).toBe("0px");
        await expect(link).not.toHaveCSS("box-shadow", /[1-9]px/);
      }
    }
  });

  test("let the panel show through a table, but not a pinned cell", async ({
    page,
  }) => {
    await page.goto("/navigation-tokens.html");
    const cells = page.locator(".bx--data-table tbody .bx--table-cell");
    expect((await style(cells.nth(1))).backgroundColor).toBe(CLEAR);
    expect((await style(cells.first())).backgroundColor).not.toBe(CLEAR);
    for (const part of ["thead", "tbody", "th", ".bx--table-sort"]) {
      const element = page.locator(`.bx--data-table ${part}`);
      expect((await style(element)).backgroundColor, part).toBe(CLEAR);
    }
  });

  test("move all that is below a lower header", async ({ page }) => {
    await page.goto("/navigation-tokens.html");
    for (const part of [
      ".bx--header",
      ".bx--header__global .bx--header__action",
    ]) {
      expect((await page.locator(part).boundingBox())?.height, part).toBe(40);
    }
    expect((await page.locator(".bx--content").boundingBox())?.y).toBe(40);
  });

  test("space and line a table's rows", async ({ page }) => {
    await page.goto("/navigation-tokens.html");
    const table = page.getByTestId("letters");
    const cell = table.locator("tbody tr").first().locator("td").last();
    await expect(cell).toHaveCSS("padding-left", "6px");
    await expect(cell).toHaveCSS("border-bottom-color", CLEAR);
    await expect(table.locator(".bx--data-table-container")).toHaveCSS(
      "border-top-width",
      "2px",
    );
  });

  test("draw a smaller mark that takes a press in as much room", async ({
    page,
  }) => {
    await page.goto("/navigation-tokens.html");
    const table = page.getByTestId("letters");
    const circle = table.locator(".bx--radio-button__appearance").first();
    const box = await circle.boundingBox();
    if (!box) throw new Error("The radio button has no circle");
    expect([box.width, box.height]).toEqual([14, 14]);
    const middle = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width + 1, middle);
    await expect(table.getByRole("radio").first()).toBeChecked();
    const label = page.locator(".bx--checkbox-label").first();
    expect(
      await label.evaluate((element) => {
        const mark = getComputedStyle(element, "::before");
        // From the top of the label to the middle of the box.
        return (
          Number.parseFloat(mark.top) +
          Number.parseFloat(mark.marginTop) +
          Number.parseFloat(mark.height) / 2
        );
      }),
    ).toBe(10);
  });

  test("keep the lines and space of a table in high contrast", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/navigation-tokens.html");
    const table = page.getByTestId("letters");
    const cell = table.locator("tbody tr").first().locator("td").last();
    await expect(cell).toHaveCSS("padding-left", "16px");
    await expect(cell).not.toHaveCSS("border-bottom-color", CLEAR);
  });

  test("keep the lines of tabs in high contrast", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/navigation-tokens.html");
    const links = page.locator(".bx--tabs .bx--tabs__nav-link");
    for (const link of [links.first(), links.nth(1)]) {
      expect((await style(link)).borderBottomWidth).toBe("2px");
    }
  });
});
