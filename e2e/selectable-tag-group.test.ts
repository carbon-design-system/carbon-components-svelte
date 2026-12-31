import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("SelectableTagGroup", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/selectable-tag-group.html");
    await expect(page.getByRole("toolbar")).toHaveCount(3);
  });

  testAxeInThemes();

  test("Tab goes from group to group, and the arrows follow the reading direction", async ({
    page,
  }) => {
    const tag = (name: string) => page.getByRole("button", { name });
    await page.keyboard.press("Tab");
    await expect(tag("Open")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(tag("Waiting for customer")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(tag("Europe")).toBeFocused();

    await setDirection(page, "rtl");
    await page.keyboard.press("ArrowLeft");
    await expect(tag("United States")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(tag("United States")).toHaveAttribute("aria-pressed", "true");
    await expect(tag("Europe")).toHaveAttribute("aria-pressed", "false");
  });
});
