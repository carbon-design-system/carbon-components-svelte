import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("SearchMenu a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/search-menu.html");
    await expect(page.getByTestId("search-input")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("combobox", { name: "Search" }).click();
    await expect(page.getByRole("listbox").first()).toBeVisible();
    await expect(
      page.getByRole("option", { name: "recent vpc" }),
    ).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a menu with a current item has none", async ({ page }) => {
    await page.goto("/search-menu.html?switcher");
    await page.getByRole("combobox", { name: "Find an order" }).click();
    await expect(
      page.getByRole("option", { name: "4500231902 Spring series Draft" }),
    ).toHaveAttribute("aria-current", "true");

    await parity(page).toHold("axe", { include: "#app" });
  });

  for (const query of ["zzz", "loading"])
    test(`the header search has none without results (${query})`, async ({
      page,
    }) => {
      await page.goto(
        `/search-menu.html?header${query === "loading" ? "&loading" : ""}`,
      );
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByTestId("header-search").fill(query);
      await expect(page.getByRole("status")).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
});
