import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("createTheme words", () => {
  for (const preset of ["clinic", "depot", "office", "night"]) {
    test(`${preset} has no accessibility violations`, async ({ page }) => {
      await page.goto(`/theme-words.html?preset=${preset}`);
      await expect(page.getByRole("button", { name: "Add" })).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("centered buttons center a tall label too", async ({ page }) => {
    await page.goto("/theme-words.html?buttons=centered");
    const button = page.getByRole("button", { name: "Plan the night" });
    await expect(button).toHaveClass(/bx--btn--xl/);
    const [above, below] = await button.evaluate((node) => {
      const text = document.createRange();
      text.selectNodeContents(node);
      const line = text.getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return [line.top - box.top, box.bottom - line.bottom];
    });
    expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
  });

  test("round corners give the buttons of a modal room", async ({ page }) => {
    await page.goto("/theme-words.html?corners=round&modal");
    const button = page.getByRole("button", { name: "Plan", exact: true });
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS("border-radius", "8px");
    const room = await button.evaluate((node) => {
      const modal = node.closest(".bx--modal-container");
      return modal
        ? modal.getBoundingClientRect().right -
            node.getBoundingClientRect().right
        : 0;
    });
    expect(room).toBeGreaterThanOrEqual(16);
  });

  // The lines and the boxes they stand in follow different tokens.
  const dividerOffset = async (page: Page, box: string, line: string) => {
    const control = page.locator(box).first();
    await expect(control).toBeAttached();
    await page.evaluate(() => {
      const { style } = document.documentElement;
      style.setProperty("--cds-size-xsmall", "2rem");
      style.setProperty("--cds-size-large", "3.5rem");
      style.setProperty("--cds-spacing-05", "1.25rem");
    });
    return control.evaluate((node, pseudo) => {
      const { top, marginTop, height } = getComputedStyle(node, pseudo);
      const middle =
        Number.parseFloat(top) +
        Number.parseFloat(marginTop) +
        Number.parseFloat(height) / 2;
      return Math.abs(middle - node.clientHeight / 2);
    }, line);
  };

  test("the line in a taller ComboBox is centered", async ({ page }) => {
    await page.goto("/combobox.html");
    expect(
      await dividerOffset(page, ".bx--list-box__selection", "::after"),
    ).toBeLessThanOrEqual(1);
  });

  test("the line in a taller batch bar is centered", async ({ page }) => {
    await page.goto("/data-table-batch-actions-overflow.html");
    expect(
      await dividerOffset(page, ".bx--batch-summary__cancel", "::before"),
    ).toBeLessThanOrEqual(1);
  });
});
