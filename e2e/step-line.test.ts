import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("step line", () => {
  test("the names of the steps stand over their marks", async ({ page }) => {
    await page.goto("/step-line.html");
    await expect(page.getByText("Receive")).toBeVisible();

    const misplaced = await page.evaluate(() => {
      const starts = (selector: string) =>
        Array.from(
          document.querySelectorAll(selector),
          (node) => node.getBoundingClientRect().left,
        );
      const labels = starts(".bx--step-line-header__label");
      return starts(".bx--step-line__mark").filter(
        (left, index) => Math.abs(left - labels[index % labels.length]) > 1,
      );
    });
    expect(misplaced).toEqual([]);

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("keeps the start of a cut Latin name in a right-to-left page", async ({
    page,
  }) => {
    await page.goto("/step-line.html");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const name = page.locator(".bx--step-line-header__label").first();
    const isStartShown = await name.evaluate((node) => {
      node.textContent =
        "Approved by the regional finance director and the board of the company";
      const range = document.createRange();
      range.setStart(node.firstChild as Text, 0);
      range.setEnd(node.firstChild as Text, 1);
      const box = node.getBoundingClientRect();
      const first = range.getBoundingClientRect();
      return node.scrollWidth > node.clientWidth && first.left >= box.left - 1;
    });
    expect(isStartShown).toBe(true);
  });
});
