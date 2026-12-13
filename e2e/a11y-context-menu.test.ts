import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ContextMenu a11y", () => {
  test("has no detectable accessibility violations when open", async ({
    page,
  }) => {
    await page.goto("/context-menu.html");
    await page.getByTestId("context-target").click({ button: "right" });
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Option 1" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
