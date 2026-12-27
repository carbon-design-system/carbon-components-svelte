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
});
