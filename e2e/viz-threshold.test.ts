import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz threshold", () => {
  for (const theme of ["white", "g100"]) {
    test(`has no accessibility violations in ${theme}`, async ({ page }) => {
      await page.goto("/viz-threshold.html");
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );
      await expect(page.getByTestId("sure")).toBeVisible();

      // Disabled text is exempt from contrast, which axe knows only for labels.
      await parity(page).toHold("axe", {
        include: "#app",
        exclude: ".bx--viz-limit--disabled",
      });
    });
  }

  test("keys go from edge to edge", async ({ page }) => {
    await page.goto("/viz-threshold.html");
    const slider = page.getByRole("slider", { name: "Sent at once up to" });

    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "€10,000");
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", "€1,000,000");
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuetext", "€1");
  });

  test("a press lands on the edge under the pointer", async ({ page }) => {
    await page.goto("/viz-threshold.html");
    const slider = page.getByRole("slider", { name: "BIC replaced" });
    const box = await slider.boundingBox();
    if (!box) throw new Error("no slider");

    // The edge at 52, near the start, where a wide thumb would miss it.
    await page.mouse.move(box.x + (box.width * 2) / 50, box.y + 10);
    await page.mouse.down();
    await expect(slider).toHaveAttribute("aria-valuetext", "52%");
    await page.mouse.move(box.x + (box.width * 48) / 50, box.y + 10);
    await page.mouse.up();
    await expect(slider).toHaveAttribute("aria-valuetext", "98%");
    await expect(page.getByTestId("events")).toContainText("change 98");
  });
});
