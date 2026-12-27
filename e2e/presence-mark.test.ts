import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("presence mark", () => {
  test("shows the face only where it fits", async ({ page }) => {
    await page.goto("/presence-mark.html");
    const avatar = (id: string) =>
      page.getByTestId(id).locator(".bx--user-avatar");

    await expect(avatar("choosing")).toBeVisible();
    await expect(avatar("choosing-narrow")).toBeHidden();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has no accessibility violations in a table", async ({ page }) => {
    await page.goto("/presence-mark.html?view=table");
    await expect(page.getByText("Given by Ines Almeida")).toBeAttached();

    await parity(page).toHold("axe", { include: "#app" });
  });
});
