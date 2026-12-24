import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("SearchMenu a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/search-menu.html");
    await expect(page.getByTestId("search-input")).toBeVisible();

    const staticResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(staticResults.violations).toEqual([]);

    await page.getByRole("combobox", { name: "Search" }).click();
    await expect(page.getByRole("listbox").first()).toBeVisible();
    await expect(
      page.getByRole("option", { name: "recent vpc" }),
    ).toBeVisible();

    const openResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(openResults.violations).toEqual([]);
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
      const results = await new AxeBuilder({ page }).include("#app").analyze();
      expect(results.violations).toEqual([]);
    });
});
