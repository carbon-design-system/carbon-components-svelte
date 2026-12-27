import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const ring = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => {
    (element as HTMLElement).focus();
    const { outlineOffset, outlineWidth } = getComputedStyle(element);
    return `${outlineWidth} ${outlineOffset}`;
  });

test.describe("motion, focus and heading tokens", () => {
  test("set the time of a transition, and a dialog waits for it", async ({
    page,
  }) => {
    await page.goto("/motion-tokens.html");
    const button = page.getByRole("button", { name: "Restart" });
    await expect(button).toHaveCSS("transition-duration", "0.3s");
    await button.click();
    const dialog = page.locator("dialog");
    await expect(dialog).toHaveAttribute("open", "");
    const closedAfter = await dialog.evaluate(async (element) => {
      const start = performance.now();
      const closed = new Promise((resolve) => {
        element.addEventListener("close", resolve, { once: true });
      });
      element.querySelector("button")?.click();
      await closed;
      return performance.now() - start;
    });
    expect(closedAfter).toBeGreaterThan(800);
  });

  test("widen the focus ring, but never thin it", async ({ page }) => {
    await page.goto("/motion-tokens.html");
    for (const selector of [".bx--tile--clickable", ".bx--text-input"]) {
      expect(await ring(page, selector), selector).toBe("3px 2px");
    }
    await page.evaluate(() => {
      document.documentElement.style.setProperty("--ccs-focus-width", "0px");
    });
    expect(await ring(page, ".bx--text-input")).toBe("2px 2px");
  });

  test("set the font of headings only", async ({ page }) => {
    await page.goto("/motion-tokens.html");
    for (const selector of ["h2", ".bx--big-number__value-row"]) {
      await expect(page.locator(selector)).toHaveCSS(
        "font-family",
        "Georgia, serif",
      );
    }
    await expect(page.locator(".bx--btn").first()).not.toHaveCSS(
      "font-family",
      /Georgia/,
    );
  });
});
