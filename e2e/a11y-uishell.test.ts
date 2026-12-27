import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("UIShell a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/uishell.html");
    await expect(page.getByTestId("main-paragraph")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("button", { name: "Profile" }).click();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("menuitem", { name: "Submenu" }).click();
    await expect(
      page.getByRole("menuitem", { name: "Sub link one" }),
    ).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  // The hidden shell stays focusable, so nothing in it may be `aria-hidden`
  // (`aria-hidden-focus`), hidden or peeked.
  test("has no violations in focus mode, hidden and peeked", async ({
    page,
  }) => {
    await page.goto("/ui-shell-focus-mode.html");
    await page.getByRole("button", { name: "Focus mode", exact: true }).click();
    await expect(page.locator("header.bx--header")).toHaveClass(
      /bx--header--focus-mode/,
    );
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("header.bx--header")).toHaveClass(
      /bx--header--peek/,
    );
    await parity(page).toHold("axe", { include: "#app" });
  });
});
