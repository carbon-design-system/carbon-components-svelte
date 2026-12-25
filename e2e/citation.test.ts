import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Citation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/citation.html");
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.getByRole("button", { name: /^Source 2/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a number stays on the line of the last word", async ({ page }) => {
    const apart = await page.getByTestId("text").evaluate((text) => {
      const widths: number[] = [];
      for (let width = 160; width < 640; width += 3) {
        text.style.width = `${width}px`;
        for (const citation of text.querySelectorAll(".bx--citation")) {
          const words = citation.firstElementChild!.getClientRects();
          const last = words[words.length - 1];
          const number = citation
            .querySelector(".bx--citation__number")!
            .getBoundingClientRect();
          if (number.top > last.bottom) widths.push(width);
        }
      }
      return widths;
    });
    expect(apart).toEqual([]);
  });

  test("the numbers aren't copied", async ({ page }) => {
    const copied = await page.getByTestId("text").evaluate((text) => {
      getSelection()!.selectAllChildren(text);
      return getSelection()!.toString();
    });
    expect(copied.trim()).toBe(
      "Both restarts last night were out-of-memory kills. A pod may use 8 GiB, and is stopped as soon as it needs more.",
    );
  });
});
