import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tabs dismissible a11y", () => {
  for (const type of ["line", "container"]) {
    test(`${type} tabs have no detectable accessibility violations`, async ({
      page,
    }) => {
      await page.goto("/tabs-dismissible.html");
      await expect(page.getByTestId(`tabs-${type}`)).toBeVisible();

      await parity(page).toHold("axe", {
        include: `[data-testid="tabs-${type}"]`,
      });
    });
  }
});
