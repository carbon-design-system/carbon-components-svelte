import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ChangeCount", () => {
  test("keeps a count without added lines on the line of its row", async ({
    page,
  }) => {
    await page.goto("/change-count.html");
    const rows = page.getByRole("table", { name: "Files" }).getByRole("row");
    await expect(rows).toHaveCount(6);

    const heights = await rows.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().height),
    );
    expect(new Set(heights).size).toBe(1);
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/change-count.html");
    await expect(page.getByText("3 added, 2 removed")).toBeAttached();

    await parity(page).toHold("axe", { include: "#app" });
  });
});
