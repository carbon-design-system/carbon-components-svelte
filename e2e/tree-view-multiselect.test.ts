import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";

/**
 * Click on a tree node's label (not its children).
 * For parent nodes, clicking the <li> center may land on a child node,
 * so we target the label div directly.
 */
function nodeLabel(
  page: Page,
  name: string,
  options?: { exact?: boolean },
): Locator {
  return page
    .getByRole("treeitem", { name, exact: options?.exact })
    .locator("> .bx--tree-node__label");
}

test.describe("TreeView multiselect", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tree-view-multiselect.html");
  });

  test("applies bx--tree--multiselect class", async ({ page }) => {
    const tree = page.getByRole("tree", { name: "Cloud Products" });
    await expect(tree).toHaveClass(/bx--tree--multiselect/);
  });

  test("Shift+click selects range of visible nodes", async ({ page }) => {
    const ai = page.getByRole("treeitem", { name: "AI / Machine learning" });
    const analytics = page.getByRole("treeitem", {
      name: "Analytics",
      exact: true,
    });
    const blockchain = page.getByRole("treeitem", { name: "Blockchain" });

    // Click AI first to set anchor
    await nodeLabel(page, "AI / Machine learning").click();

    // Analytics is expanded (expandedIds=[1]), so its children are visible.
    // Shift+click Blockchain to range-select visible nodes between AI and Blockchain.
    await nodeLabel(page, "Blockchain").click({ modifiers: ["Shift"] });

    await expect(ai).toHaveAttribute("aria-selected", "true");
    await expect(analytics).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Analytics Engine" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Cloud SQL Query" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Db2 Warehouse on Cloud" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(blockchain).toHaveAttribute("aria-selected", "true");
  });

  test("Ctrl+click in deep mode selects parent and all descendants", async ({
    page,
  }) => {
    await page.getByTestId("set-deep").click();

    const analytics = page.getByRole("treeitem", {
      name: "Analytics",
      exact: true,
    });

    // Plain click to clear selection
    await nodeLabel(page, "AI / Machine learning").click();

    await nodeLabel(page, "Analytics", { exact: true }).click({
      modifiers: ["ControlOrMeta"],
    });

    // Analytics and visible descendants should be aria-selected
    await expect(analytics).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Analytics Engine" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Cloud SQL Query" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("treeitem", { name: "IBM Db2 Warehouse on Cloud" }),
    ).toHaveAttribute("aria-selected", "true");

    // Deep mode also selects non-visible descendants (Apache Spark=3, Hadoop=4)
    const selectedIdsText = await page
      .getByTestId("selected-ids")
      .textContent();
    expect(selectedIdsText).not.toBeNull();
    const ids = JSON.parse(selectedIdsText as string);
    expect(ids).toContain(3); // Apache Spark (not visible, parent collapsed)
    expect(ids).toContain(4); // Hadoop (not visible, parent collapsed)
  });
});
