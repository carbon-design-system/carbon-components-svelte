import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TreeSelect a11y", () => {
  test("has no detectable accessibility violations, open or closed", async ({
    page,
  }) => {
    await page.goto("/tree-select.html");
    await expect(page.getByTestId("multi")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("combobox", { name: "Multi", exact: true }).click();
    await expect(page.getByRole("treeitem", { name: "Germany" })).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a menu that lists what a search found has no violations", async ({
    page,
  }) => {
    await page.goto("/tree-select.html");
    await page.getByRole("combobox", { name: "Multi search" }).fill("ger");
    await expect(page.getByRole("option", { name: /^Germany/ })).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a windowed menu has no violations", async ({ page }) => {
    await page.goto("/tree-select.html");
    await page.getByRole("combobox", { name: "Big single" }).click();
    await expect(page.getByRole("tree")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("open columns have no violations", async ({ page }) => {
    await page.goto("/tree-select-columns.html?any&id=brakes/discs-and-pads");
    await page.getByRole("combobox", { name: "Category" }).click();
    await expect(page.getByRole("group", { name: "Brakes" })).toBeVisible();

    // axe exempts the popup of a combobox from this rule, but not a list that
    // scrolls inside it. The highlight scrolls each column from the field.
    await parity(page).toHold("axe", {
      include: "#app",
      disableRules: ["scrollable-region-focusable"],
    });
  });

  test("every size and state has no violations", async ({ page }) => {
    await page.goto("/tree-select-states.html");
    await expect(page.getByTestId("fluid")).toBeVisible();

    // A disabled control is exempt from contrast, but its helper text is not
    // tagged as disabled for axe.
    await parity(page).toHold("axe", {
      include: "#app",
      exclude: '[data-testid$="-disabled"]',
    });
  });
});
