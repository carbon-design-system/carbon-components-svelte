import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** What is drawn of a surface, and the space it leaves to the one above. */
const surface = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        gradients: style.backgroundImage.split("linear-gradient").length - 1,
        line: style.borderTopWidth,
        shadow: style.boxShadow,
      };
    });

const SURFACES = {
  page: ".bx--content",
  bar: ".bx--header",
  tile: ".bx--tile--clickable",
  card: ".bx--card",
  table: ".bx--data-table-container",
  selected: ".bx--tile--is-selected",
  primary: ".bx--btn-set .bx--btn--primary",
  secondary: ".bx--btn-set .bx--btn--secondary",
};

test.describe("--ccs-*-fill, -edge and -shadow tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 });
  });

  test("draw every surface", async ({ page }) => {
    await page.goto("/surface-tokens.html");
    for (const [name, selector] of Object.entries(SURFACES)) {
      expect((await surface(page, selector)).gradients, name).toBe(1);
    }
    for (const name of ["tile", "card", "table", "secondary"] as const) {
      const { line, shadow } = await surface(page, SURFACES[name]);
      expect(line, name).toBe("1px");
      expect(shadow, name).toMatch(/rgba?\(.*[1-9]px/);
    }
    const action = await surface(page, ".bx--header__action");
    expect(action.gradients).toBe(0);
    expect(action.shadow).toBe("rgba(0, 0, 0, 0) 0px 0px 0px 0px");
    // The panel's fill runs behind the title and the toolbar.
    for (const part of [".bx--data-table-header", ".bx--table-toolbar"]) {
      await expect(page.locator(part)).toHaveCSS(
        "background-color",
        "rgba(0, 0, 0, 0)",
      );
    }
    const [first, second] = await page
      .locator(".bx--tile-group .bx--tile")
      .evaluateAll((tiles) =>
        tiles.map((tile) => tile.getBoundingClientRect()),
      );
    expect(second.top - first.bottom).toBe(8);
  });

  test("lift a surface on hover and press a button in", async ({ page }) => {
    await page.goto("/surface-tokens.html");
    const primary = page.locator(SURFACES.primary);
    const rest = await surface(page, SURFACES.primary);
    await primary.hover();
    expect((await surface(page, SURFACES.primary)).gradients).toBe(2);
    await page.mouse.down();
    const pressed = await surface(page, SURFACES.primary);
    await page.mouse.up();
    expect(rest.shadow).not.toContain("inset");
    // The ring of a focused button stays above the pressed shadow.
    expect(pressed.shadow.match(/inset/g)?.length).toBe(3);

    await page.locator(SURFACES.selected).first().hover();
    expect((await surface(page, SURFACES.selected)).gradients).toBe(2);
  });

  test("color all that a selected tile or row says", async ({ page }) => {
    await page.goto("/surface-tokens.html");
    const text = "rgb(33, 13, 2)";
    const row = page.locator(".bx--data-table--selected");
    await expect(page.locator(SURFACES.selected).first()).toHaveCSS(
      "color",
      text,
    );
    await expect(
      page.locator(".bx--tile--is-selected .bx--tile__checkmark svg").first(),
    ).toHaveCSS("fill", text);
    await expect(row.locator("td").last()).toHaveCSS("color", text);
    expect(
      await row.evaluate((node) =>
        getComputedStyle(node).getPropertyValue("--cds-focus"),
      ),
    ).toBe("#210d02");
    await expect(row.locator("td").last()).toHaveCSS(
      "background-color",
      "rgb(255, 183, 132)",
    );
    await expect(
      page.locator("tbody tr:not(.bx--data-table--selected) td").last(),
    ).not.toHaveCSS("color", text);
  });

  test("color a checked box and toggle", async ({ page }) => {
    await page.goto("/surface-tokens.html");
    const color = (selector: string, part: string) =>
      page
        .locator(selector)
        .last()
        .evaluate((element, pseudo) => {
          const style = getComputedStyle(element, pseudo);
          return [style.backgroundColor, style.borderBottomColor];
        }, part);
    const box = ".column .bx--checkbox-label";
    expect(await color(box, "::before")).toEqual(
      Array(2).fill("rgb(0, 93, 93)"),
    );
    expect((await color(box, "::after"))[1]).toBe("rgb(217, 251, 251)");
    const track = ".bx--toggle__switch";
    expect((await color(track, "::before"))[0]).toBe("rgb(0, 93, 93)");
    expect((await color(track, "::after"))[0]).toBe("rgb(217, 251, 251)");
    // In a selected row the box has the color of the row's text.
    const row = ".bx--data-table--selected .bx--checkbox-label";
    expect((await color(row, "::before"))[0]).toBe("rgb(33, 13, 2)");
  });

  test("cut the corners of every button, in a set too", async ({ page }) => {
    await page.goto("/surface-tokens.html");
    const radii = () =>
      page
        .locator(".bx--btn-set .bx--btn")
        .evaluateAll((buttons) =>
          buttons.map((button) => getComputedStyle(button).borderRadius),
        );
    expect(await radii()).toEqual(["6px", "6px"]);
    await page.evaluate(() => {
      const root = document.documentElement;
      root.style.setProperty("--ccs-button-corners", "14px 0");
    });
    expect(await radii()).toEqual(["14px 0px", "14px 0px"]);
  });

  test("keep the line of a button and a selected tile in high contrast", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.goto("/surface-tokens.html");
    await page.evaluate(() => {
      const { style } = document.documentElement;
      for (const name of ["selected", "button-primary", "button-secondary"]) {
        style.setProperty(`--ccs-${name}-edge`, "0px solid");
      }
    });
    expect((await surface(page, SURFACES.secondary)).line).toBe("0px");
    await page.emulateMedia({ forcedColors: "active" });
    for (const name of ["selected", "primary", "secondary"] as const) {
      expect((await surface(page, SURFACES[name])).line, name).toBe("1px");
    }
  });

  test("leave no gradient in high contrast", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/surface-tokens.html");
    for (const [name, selector] of Object.entries(SURFACES)) {
      const { gradients, shadow } = await surface(page, selector);
      expect(gradients, name).toBe(0);
      expect(shadow, name).toBe("none");
    }
  });
});
