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

test("an InlineLoading sits at the end of the toolbar", async ({ page }) => {
  const gap = await page.getByTestId("refresh").evaluate((el) => {
    const toolbar = el.querySelector(".bx--toolbar-content");
    const text = el.querySelector(".bx--inline-loading__text");
    if (!toolbar || !text) throw new Error("missing node");
    return (
      toolbar.getBoundingClientRect().right - text.getBoundingClientRect().right
    );
  });
  expect(gap).toBe(16);
});
