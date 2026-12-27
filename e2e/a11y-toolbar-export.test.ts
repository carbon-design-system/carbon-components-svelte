import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ToolbarExport a11y", () => {
  for (const [query, trigger] of [
    ["", "Export"],
    ["selected", "Export selected"],
  ]) {
    test(`the open "${trigger}" menu has no detectable violations`, async ({
      page,
    }) => {
      await page.goto(`/toolbar-export.html?${query}`);
      await page.getByRole("button", { name: trigger, exact: true }).click();
      await expect(
        page.getByRole("menuitem", { name: "Export CSV" }),
      ).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
