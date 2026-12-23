import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/data-table-loading.html");
});

test("a loading DataTable has no detectable accessibility violations", async ({
  page,
}) => {
  await expect(
    page.getByTestId("refresh").getByRole("cell", { name: "PO-4120" }),
  ).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});
