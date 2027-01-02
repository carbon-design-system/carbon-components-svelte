import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

/** The texts and icons in `box`, as `text: color`, that aren't in `color`. */
const inOtherColors = (box: Locator, color: string) =>
  box.evaluate((root, wanted) => {
    const found: string[] = [];
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { parentElement: part, textContent } = texts.currentNode;
      if (!part || !textContent?.trim()) continue;
      // Hidden ones, such as the text of the definition.
      if (part.closest(".bx--visually-hidden, .bx--assistive-text, [hidden]"))
        continue;
      const own = getComputedStyle(part).color;
      if (own !== wanted) found.push(`${textContent.trim()}: ${own}`);
    }
    for (const icon of root.querySelectorAll(
      ".bx--star-rating__icon, .bx--copy-text svg",
    )) {
      const { fill } = getComputedStyle(icon);
      if (fill !== wanted) found.push(`${icon.classList}: ${fill}`);
    }
    return found;
  }, color);

test.describe("text in a dark bubble", () => {
  for (const kind of ["toggletip", "tooltip", "coachmark"]) {
    test(`has the color of the surface it is on: ${kind}`, async ({ page }) => {
      await page.goto(`/bubble-text.html?kind=${kind}`);
      await page.getByRole("button").first().click();
      const parts = page.getByTestId("parts");
      await expect(parts).toBeVisible();
      await page.mouse.move(0, 0);
      expect.soft(await inOtherColors(parts, "rgb(255, 255, 255)")).toEqual([]);
      expect
        .soft(
          await inOtherColors(page.getByTestId("filled"), "rgb(22, 22, 22)"),
        )
        .toEqual([]);
    });
  }

  test("a hovered copy button keeps its icon on its light fill", async ({
    page,
  }) => {
    await page.goto("/bubble-text.html");
    await page.getByRole("button").first().click();
    const copy = page.getByTestId("parts").getByRole("button", {
      name: "Copy to clipboard",
    });
    await copy.hover();
    await expect(copy.locator("svg")).toHaveCSS("fill", "rgb(22, 22, 22)");
  });
});
