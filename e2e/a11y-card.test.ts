import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Card a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/card.html");

    // A static card with actions, and clickable link, button and disabled
    // cards, each named by its title.
    await expect(
      page.getByRole("link", { name: "Usage forecast" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Project settings" }),
    ).toBeVisible();
    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    // The footer's overflow menu, open.
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
    const open = await new AxeBuilder({ page }).include("#app").analyze();
    await parity(open).toHaveNoAxeViolations();
  });
});
