import { expect, test } from "./helpers/host";

test.describe("TreeView", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tree-view.html");
  });

  test("expands node when toggle is clicked", async ({ page }) => {
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).not.toBeVisible();

    await page
      .getByRole("treeitem", { name: "Parent 1" })
      .locator(".bx--tree-parent-node__toggle")
      .click();

    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).toBeVisible();
  });

  test("Enter expands focused parent node", async ({ page }) => {
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).not.toBeVisible();

    await page.getByRole("treeitem", { name: "Parent 1" }).focus();
    await page.keyboard.press("Enter");

    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).toBeVisible();
  });

  test("ArrowRight expands and ArrowLeft collapses parent", async ({
    page,
  }) => {
    await page.getByRole("treeitem", { name: "Parent 1" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).not.toBeVisible();
  });
});
