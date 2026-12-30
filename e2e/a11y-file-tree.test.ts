import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("FileTree a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/file-tree.html");
    await expect(page.getByTestId("file-tree")).toBeVisible();
    await expect(page.getByTestId("file-tree-search")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });
});
