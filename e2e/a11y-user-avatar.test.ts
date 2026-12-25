import AxeBuilder from "@axe-core/playwright";
import { getAXTree } from "./helpers/ax-tree";
import { expect, test } from "./helpers/host";

test.describe("UserAvatar a11y", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/user-avatar.html");
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await expect(page.getByTestId("statuses")).toBeVisible();

    const results = await new AxeBuilder({ page }).include("#app").analyze();

    expect(results.violations).toEqual([]);
  });

  // The status dot is hidden, so the status must reach the name in
  // Chromium's own tree, which NVDA and JAWS read in Chrome and Edge.
  test("puts the status in the name of a button, a link and a tooltip trigger", async ({
    page,
  }) => {
    await expect(page.getByTestId("names")).toBeVisible();
    const tree = await getAXTree(page);
    for (const [role, name] of [
      ["button", "Priya Shah, busy"],
      ["link", "Ann One, away"],
      // The tooltip's trigger is named by its content. Chromium puts a space
      // between the flex avatar's items, unvoiced before a comma.
      ["button", "Ada Lovelace, online"],
    ] as const) {
      expect
        .soft(await tree.query(role, name), `${role} "${name}"`)
        .toHaveLength(1);
    }
    await tree.dispose();
  });
});
