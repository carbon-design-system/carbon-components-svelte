import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const RAIL_WIDTH = 48;
const EXPANDED_WIDTH = 256;

const box = (target: Locator) =>
  target.evaluate((el) => {
    const { left, right, top, width } = el.getBoundingClientRect();
    return { left, right, top, width };
  });
const width = async (target: Locator) => (await box(target)).width;

test.describe("SideNav rail that opens with a press", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/side-nav-rail-press.html");
  });

  test("shows a name beside its icon and stays narrow", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Pages" });
    const compute = page.getByRole("button", { name: "Compute" });
    const tooltip = page.locator("[data-tooltip-type]");

    await compute.hover();
    await expect(tooltip).toHaveText("Compute");
    expect((await box(tooltip)).left).toBeGreaterThanOrEqual(RAIL_WIDTH);
    // Past the width transition.
    await page.waitForTimeout(250);
    expect(await width(nav)).toBe(RAIL_WIDTH);

    await page.getByRole("link", { name: "Overview" }).focus();
    await expect(tooltip).toHaveText("Overview");
    await page.waitForTimeout(250);
    expect(await width(nav)).toBe(RAIL_WIDTH);
  });

  test("shows a badge as a dot on the icon", async ({ page }) => {
    const button = page.getByRole("button", { name: /2 need attention/ });
    const dot = await box(button.locator(".bx--badge-indicator"));
    const icon = await box(button.locator("svg").first());

    expect(dot.width).toBe(8);
    expect(Math.abs(dot.left + 4 - icon.right)).toBeLessThanOrEqual(1);
    expect(dot.top).toBeLessThan(icon.top);
  });

  test("opens over the page, and the page doesn't move", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Pages" });
    const heading = page.getByRole("heading", { name: "Instances" });
    const { left } = await box(heading);

    await page.getByRole("button", { name: "Compute" }).click();
    await expect.poll(() => width(nav)).toBe(EXPANDED_WIDTH);
    expect((await box(heading)).left).toBe(left);

    await page.getByRole("link", { name: "Images" }).click();
    await expect.poll(() => width(nav)).toBe(RAIL_WIDTH);
    await expect(page.locator(".bx--side-nav__item--active")).toHaveText(
      /Compute/,
    );
  });

  test("stays open beside the page from the menu button", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Pages" });
    const heading = page.getByRole("heading", { name: "Instances" });
    const { left } = await box(heading);

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect.poll(() => width(nav)).toBe(EXPANDED_WIDTH);
    expect((await box(heading)).left).toBe(left + EXPANDED_WIDTH - RAIL_WIDTH);
    await expect(page.locator(".bx--side-nav__overlay-active")).toHaveCount(0);

    await page.getByRole("button", { name: "Close menu" }).click();
    await expect.poll(() => width(nav)).toBe(RAIL_WIDTH);
    expect((await box(heading)).left).toBe(left);
  });
});
