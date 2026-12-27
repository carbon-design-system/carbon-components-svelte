import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ToolbarSortBy a11y", () => {
  for (const query of ["", "unsorted"]) {
    test(`the open panel has no detectable violations (${query || "sorted"})`, async ({
      page,
    }) => {
      await page.goto(`/toolbar-sort-by.html?${query}`);
      await page.getByRole("button", { name: "Sort", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Sort" })).toBeVisible();
      await parity(page).toHold("axe", { include: "body" });
    });
  }
});
