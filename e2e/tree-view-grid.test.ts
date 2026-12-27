import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

test.describe("TreeViewGrid", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tree-view-grid.html");
    await expect(page.getByRole("treegrid")).toBeVisible();
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    const initial = await new AxeBuilder({ page }).include("#app").analyze();
    expect(initial.violations).toEqual([]);

    await page
      .locator("[data-tree-row-id=us-east-api]")
      .locator(".bx--tree-grid__toggle")
      .click();
    await page.locator("[data-tree-row-id=us-east-cache] td").nth(1).click();
    await expect(page.getByTestId("selected")).toHaveText("us-east-cache");

    const expanded = await new AxeBuilder({ page }).include("#app").analyze();
    expect(expanded.violations).toEqual([]);
  });

  test("Shift+click selects the rows between, not their text", async ({
    page,
  }) => {
    await page.goto("/tree-view-grid.html?multiselect");
    const cell = (id: string) =>
      page.locator(`[data-tree-row-id=${id}] td`).nth(1);
    await cell("us-east").click();
    await cell("us-east-cache").click({ modifiers: ["Shift"] });

    // The database between them is disabled.
    await expect(page.getByTestId("selected")).toHaveText(
      "us-east,us-east-api,us-east-cache",
    );
    expect(await page.evaluate(() => String(getSelection()))).toBe("");
  });

  test("is one tab stop however many controls the cells hold", async ({
    page,
  }) => {
    // 12 controls (links, toggles, menus) and a roving row: one Tab enters,
    // the next leaves.
    await page.keyboard.press("Tab");
    await expect(page.locator("[data-tree-row-id=us-east]")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("tbody").locator(":focus")).toHaveCount(0);
  });

  test("reaches an overflow menu and a toggle with the arrow keys", async ({
    page,
  }) => {
    const row = page.locator("[data-tree-row-id=us-east]");
    await row.focus();
    for (let i = 0; i < 6; i++) {
      // eslint-disable-next-line no-await-in-loop -- keys go in order
      await page.keyboard.press("ArrowRight");
    }
    await expect(row.locator("td").nth(5)).toBeFocused();

    await page.keyboard.press("Enter");
    const trigger = row.getByRole("button", { name: "Actions for US East" });
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Restart" })).toBeFocused();
    // Escape closes the menu first, and a second one returns to the cell.
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(row.locator("td").nth(5)).toBeFocused();

    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("F2");
    const toggle = row.getByRole("switch");
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(toggle).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(row.locator("td").nth(4)).toBeFocused();
    await expect(page.getByTestId("selected")).toHaveText("");
  });

  test("does not select a row for a click on its link", async ({ page }) => {
    await page
      .locator("[data-tree-row-id=us-east]")
      .getByRole("link", { name: "Platform" })
      .click();
    await expect(page.getByTestId("selected")).toHaveText("");
  });

  test("keeps its column widths as rows expand", async ({ page }) => {
    const widths = () =>
      page
        .locator("thead th")
        .evaluateAll((cells) =>
          cells.map((cell) => Math.round(cell.getBoundingClientRect().width)),
        );
    const before = await widths();
    await page
      .locator("[data-tree-row-id=us-east-api]")
      .locator(".bx--tree-grid__toggle")
      .click();
    await expect(
      page.locator("[data-tree-row-id=us-east-api-canary]"),
    ).toBeVisible();
    expect(await widths()).toEqual(before);
  });

  test("does not squeeze the tree column at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const name = await page
      .locator("thead th")
      .first()
      .evaluate((cell) => cell.getBoundingClientRect().width);
    // 12rem, the floor for a column with no `width`.
    expect(name).toBeGreaterThanOrEqual(192);
  });

  test("scrolls inside its container at 320px, not the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    // The toggles' visually hidden inputs sit past the fold.
    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(pageWidth).toBe(320);
  });

  test("expands for a press just outside the 16px caret", async ({ page }) => {
    const row = page.locator("[data-tree-row-id=us-east-api]");
    const caret = await row.locator(".bx--tree-grid__toggle").boundingBox();
    expect(caret?.width).toBe(16);
    if (!caret) return;
    // 3px before the caret, inside its 24px hit area.
    await page.mouse.click(caret.x - 3, caret.y + caret.height / 2);
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("selected")).toHaveText("");
  });

  test("selects a leaf row for a press on its empty toggle box", async ({
    page,
  }) => {
    await page
      .locator("[data-tree-row-id=us-east-cache]")
      .locator(".bx--tree-grid__toggle")
      .click();
    await expect(page.getByTestId("selected")).toHaveText("us-east-cache");
  });

  test("skips a disabled row's controls with Tab", async ({ page }) => {
    // The fixture passes `disabled={node.disabled}` to each control, as the
    // docs ask; with `widgetNavigation="tab"` each control is a tab stop.
    await page.goto("/tree-view-grid.html?tab");
    const rows = [];
    for (let i = 0; i < 16; i++) {
      // eslint-disable-next-line no-await-in-loop -- keys go in order
      await page.keyboard.press("Tab");
      rows.push(
        await page.evaluate(() =>
          document.activeElement
            ?.closest("tr")
            ?.getAttribute("data-tree-row-id"),
        ),
      );
    }
    expect(rows).toContain("us-east-cache");
    expect(rows).not.toContain("us-east-db");
    await expect(
      page.locator("[data-tree-row-id=us-east-db] .bx--link"),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("shows the empty state in one row, with its link in reach", async ({
    page,
  }) => {
    await page.goto("/tree-view-grid.html?empty");
    const empty = page.locator("tbody td");
    await expect(empty).toHaveCount(1);
    await expect(empty).toHaveAttribute("colspan", "6");
    await expect(empty).toContainText("No resources in this account yet.");
    const axe = await new AxeBuilder({ page }).include("#app").analyze();
    expect(axe.violations).toEqual([]);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Create a resource" }),
    ).toBeFocused();
  });

  test("sorts a branch's children from the keyboard, and keeps focus on the name", async ({
    page,
  }) => {
    await page.goto("/tree-view-grid.html?sortable");
    const names = page.locator("tbody tr td:first-child");
    await expect(names).toHaveText([
      "US East",
      "api",
      "db (locked)",
      "cache",
      "EU West",
      "AP South",
    ]);

    const cost = page.getByRole("button", { name: "Cost" });
    await cost.focus();
    await page.keyboard.press("Enter");
    await expect(names).toHaveText([
      "AP South",
      "EU West",
      "US East",
      "cache",
      "api",
      "db (locked)",
    ]);
    await expect(cost).toBeFocused();
    const axe = await new AxeBuilder({ page }).include("#app").analyze();
    expect(axe.violations).toEqual([]);
  });

  test("fits a phone with one value under the name", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.goto("/tree-view-grid.html?phone&sortable");

    // The column names stay for screen readers, and take half a border.
    const head = await page.locator("thead").boundingBox();
    expect(head?.height).toBeLessThan(1);
    await expect(
      page.getByRole("columnheader", { name: "Actions" }),
    ).toHaveCount(1);

    const grid = await page.getByRole("treegrid").boundingBox();
    expect(grid?.width).toBeLessThanOrEqual(390);
    const menu = await page
      .getByRole("button", { name: "Actions for US East" })
      .boundingBox();
    expect(menu?.width).toBe(48);
    expect(menu?.height).toBeGreaterThanOrEqual(48);

    const axe = await new AxeBuilder({ page }).include("#app").analyze();
    expect(axe.violations).toEqual([]);
  });

  test("draws a focus ring on a row and on a cell", async ({ page }) => {
    const row = page.locator("[data-tree-row-id=us-east]");
    await row.focus();
    await expect(row).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("ArrowRight");
    await expect(row.locator("td").first()).toHaveCSS("outline-style", "solid");
    await expect(row).not.toBeFocused();
  });

  test("fills its box with a sticky header", async ({ page }) => {
    await page.goto("/tree-view-grid.html?sticky&phone");
    const [box, table] = await Promise.all([
      page.locator(".bx--data-table_inner-container").boundingBox(),
      page.getByRole("treegrid").boundingBox(),
    ]);
    if (!box || !table) throw new Error("grid is not painted");
    expect(table.width).toBeCloseTo(box.width, 0);
  });
});
