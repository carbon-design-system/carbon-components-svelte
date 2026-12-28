import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

/** Top left, top right, bottom right, bottom left. */
const corners = (part: Locator) =>
  part.evaluate((node) => {
    const style = getComputedStyle(node);
    return [
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomRightRadius,
      style.borderBottomLeftRadius,
    ].map((radius) => Number.parseFloat(radius));
  });

test.describe("--ccs-radius-* tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/corner-tokens.html");
  });

  test("round the outer corners of parts that touch", async ({ page }) => {
    const button = (name: string) =>
      corners(page.getByRole("button", { name, exact: true }));

    expect(await button("Cancel")).toEqual([8, 0, 0, 8]);
    expect(await button("Send")).toEqual([0, 8, 8, 0]);
    expect(await corners(page.getByLabel("Host"))).toEqual([8, 0, 0, 8]);
    expect(await corners(page.getByLabel("Port"))).toEqual([0, 0, 0, 0]);
    expect(await button("Go")).toEqual([0, 8, 8, 0]);
  });

  test("round what fills a container only at its corners", async ({ page }) => {
    const button = (name: string) =>
      corners(page.getByRole("button", { name, exact: true }));

    expect(await button("Stop")).toEqual([0, 0, 0, 12]);
    expect(await button("Restart")).toEqual([0, 0, 12, 0]);
    expect(await button("Next page")).toEqual([0, 0, 12, 0]);
    expect(await corners(page.locator(".bx--data-table-content"))).toEqual([
      12, 12, 0, 0,
    ]);
  });

  test("take one radius per corner inside a container", async ({ page }) => {
    await page.locator(".bx--card").evaluate((card) => {
      const root = card.closest<HTMLElement>("[style*='radius-container']");
      root?.style.setProperty("--ccs-radius-container", "14px 0");
    });
    const parts = {
      ".bx--card__media": [14, 0, 0, 0],
      ".bx--data-table-content": [14, 0, 0, 0],
      ".bx--pagination__button--forward": [0, 0, 14, 0],
    };
    for (const [part, radii] of Object.entries(parts)) {
      expect(await corners(page.locator(part)), part).toEqual(radii);
    }
    await page.locator(".bx--pagination").evaluate((bar) => bar.remove());
    expect(await corners(page.locator(".bx--data-table-content"))).toEqual([
      14, 0, 14, 0,
    ]);
  });
});
