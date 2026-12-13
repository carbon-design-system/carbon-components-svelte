import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ComposedModal a11y", () => {
  test("has no detectable accessibility violations when open", async ({
    page,
  }) => {
    await page.goto("/composed-modal.html");
    await page.getByTestId("open-modal").click();
    await expect(page.getByTestId("modal-body")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
