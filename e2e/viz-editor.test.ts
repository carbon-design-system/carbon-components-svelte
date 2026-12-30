import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const middle = ({ x, y, width, height }) =>
  [Math.round(x + width / 2), Math.round(y + height / 2)] as const;

test.describe("viz editor", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1000 });
    await page.goto("/viz-editor.html");
    await expect(page.getByTestId("editor")).toBeVisible();
  });

  testAxeInThemes();

  test("a node follows the pointer, and the view stays", async ({ page }) => {
    const chart = page.getByTestId("editor");
    const node = chart.getByRole("option", { name: /^Place the order/ });
    const other = chart.getByRole("option", { name: /^Site lead/ });
    const [from, still] = [await node.boundingBox(), await other.boundingBox()];
    const [x, y] = middle(from);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 40, y + 80, { steps: 4 });
    await page.mouse.up();
    await expect(page.getByTestId("state")).toContainText("order 856,176");
    const to = await node.boundingBox();
    expect(to.x - from.x).toBeCloseTo(-40, 0);
    expect(to.y - from.y).toBeCloseTo(80, 0);
    expect(await other.boundingBox()).toEqual(still);

    await chart.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByTestId("state")).toContainText("order 896,96");
  });

  test("a drag from a port makes a link, and shows where it can end", async ({
    page,
  }) => {
    const chart = page.getByTestId("editor");
    const ports = chart.locator(".bx--viz-editor__port");
    await expect(ports).toHaveCount(6);
    const node = await chart
      .getByRole("option", { name: /^Site lead/ })
      .boundingBox();
    const [x, y] = middle(
      await chart.getByRole("option", { name: /^Place the/ }).boundingBox(),
    );
    // Beside the dot, which is easier to hit than it looks.
    await page.mouse.move(
      Math.round(node.x + node.width + 8),
      Math.round(node.y + node.height / 2),
    );
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 6 });
    // Not at the node itself, nor where it is linked already.
    await expect(ports).toHaveCount(6 + 4);
    await page.mouse.up();
    await expect(page.getByTestId("state")).toContainText("lead->order");
    await expect(ports).toHaveCount(6);
  });

  test("the wheel scrolls the page when nothing is out of view", async ({
    page,
  }) => {
    const small = await page
      .getByTestId("editor")
      .getByRole("listbox")
      .boundingBox();
    await page.mouse.move(...middle(small));
    await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(120);

    const chart = page.getByTestId("editor-many");
    await chart.scrollIntoViewIfNeeded();
    const node = chart.getByRole("option", { name: /^Step 1 / });
    const before = await node.boundingBox();
    await page.mouse.move(
      ...middle(await chart.getByRole("listbox").boundingBox()),
    );
    await page.mouse.wheel(0, 120);
    await expect
      .poll(async () => (await node.boundingBox()).y - before.y)
      .toBeCloseTo(-120, 0);
  });

  test("a name that is cut has a tooltip", async ({ page }) => {
    const chart = page.getByTestId("editor-back");
    const tooltip = chart.locator(".bx--viz-chart-tooltip");
    await chart.scrollIntoViewIfNeeded();
    const names = chart.locator(".bx--viz-canvas__name");
    await names.filter({ hasText: "Clean all parts" }).hover();
    await expect(tooltip).toHaveText(
      "Clean all parts, dry them, and look for cracks or wear",
    );
    await page.mouse.move(
      ...middle(await chart.getByText(/^Tight for/).boundingBox()),
    );
    await expect(tooltip).toHaveText("Tight for ten minutes at full pressure");
    await names.filter({ hasText: "Take the pump apart" }).hover();
    await expect(tooltip).toHaveCount(0);
  });
});
