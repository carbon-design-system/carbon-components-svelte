import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("UIShell a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/uishell.html");
    await expect(page.getByTestId("main-paragraph")).toBeVisible();

    const staticResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(staticResults.violations).toEqual([]);

    await page.getByRole("button", { name: "Profile" }).click();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();

    const profileMenuResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(profileMenuResults.violations).toEqual([]);

    await page.getByRole("menuitem", { name: "Submenu" }).click();
    await expect(
      page.getByRole("menuitem", { name: "Sub link one" }),
    ).toBeVisible();

    const headerNavResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(headerNavResults.violations).toEqual([]);
  });

  // The hidden shell stays focusable, so nothing in it may be `aria-hidden`
  // (`aria-hidden-focus`), hidden or peeked.
  test("has no violations in focus mode, hidden and peeked", async ({
    page,
  }) => {
    await page.goto("/ui-shell-immersive.html");
    await page.getByRole("button", { name: "Focus mode" }).click();
    await expect(page.locator("header.bx--header")).toHaveClass(
      /bx--header--immersive/,
    );
    const hidden = await new AxeBuilder({ page }).include("#app").analyze();
    expect(hidden.violations).toEqual([]);

    await page.keyboard.press("Tab");
    await expect(page.locator("header.bx--header")).toHaveClass(
      /bx--header--peek/,
    );
    const peeked = await new AxeBuilder({ page }).include("#app").analyze();
    expect(peeked.violations).toEqual([]);
  });
});
