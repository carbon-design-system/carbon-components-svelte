import AxeBuilder from "statius/axe";
import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const open = async (page: Page, query = "") => {
  await page.goto(`/timeline.html?${query}`);
  await expect(page.locator(".bx--timeline").first()).toBeVisible();
};

const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();

test.describe("Timeline a11y", () => {
  // One mount, scanned in each state.
  test("has no violations in White, with earlier events shown, and in Gray 100 RTL", async ({
    page,
  }) => {
    await open(page);
    expect.soft((await axe(page)).violations, "white").toEqual([]);

    await page.getByRole("button", { name: "Show 3 earlier events" }).click();
    expect.soft((await axe(page)).violations, "earlier events").toEqual([]);

    await page.evaluate(() => {
      document.documentElement.classList.add("bx--g100");
      document.documentElement.setAttribute("dir", "rtl");
    });
    expect.soft((await axe(page)).violations, "gray 100, rtl").toEqual([]);

    await open(page, "only=xs-days");
    expect.soft((await axe(page)).violations, "size xs").toEqual([]);
  });
});
