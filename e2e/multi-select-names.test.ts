import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("selected names in the closed field", () => {
  test("shows as many names as fit, then how many more", async ({ page }) => {
    await page.goto("/multi-select-names.html");
    const names = page.locator(".bx--multi-select__names");

    await expect(names.nth(0)).toHaveText("db-prod-tok-0004 +6");
    await expect(names.nth(1)).toHaveText("Dallas, Frankfurt, Madrid, Osaka");
    await parity(page).toHold("axe", { include: "#app" });

    await page.addStyleTag({ content: "#app > div { zoom: 1.25 }" });
    await page.addStyleTag({
      content: ".bx--multi-select__wrapper { inline-size: 12rem }",
    });
    await expect(names.nth(1)).toHaveText("Dallas +3");
  });

  test("has all names as its title while one is cut or left out", async ({
    page,
  }) => {
    await page.goto("/multi-select-names.html");
    const fields = page.getByRole("combobox");
    await expect(fields.nth(0)).toHaveAttribute(
      "title",
      /^db-prod-tok-0004, .*-0010$/,
    );
    const regions = "Dallas, Frankfurt, Madrid, Osaka";
    await expect(page.locator(".bx--multi-select__names").nth(1)).toHaveText(
      regions,
    );
    await expect(fields.nth(1)).not.toHaveAttribute("title");

    await page.addStyleTag({
      content: ".bx--multi-select__wrapper { inline-size: 6rem }",
    });
    await expect(fields.nth(1)).toHaveAttribute("title", regions);
    // One name, cut by an ellipsis.
    await expect(fields.nth(2)).toHaveAttribute("title", "Dallas");

    await fields.nth(0).click();
    await expect(fields.nth(0)).not.toHaveAttribute("title");
  });

  test("a TreeSelect has them too", async ({ page }) => {
    await page.goto("/disabled-fields.html");
    const fields = page
      .locator('[data-testid="enabled"] [data-field="TreeSelect names"]')
      .getByRole("combobox", { name: "Teams" });
    await expect(fields).toHaveCount(2);
    for (const index of [0, 1])
      await expect(fields.nth(index)).not.toHaveAttribute("title");

    await page.addStyleTag({
      content: ".bx--tree-select { inline-size: 10rem }",
    });
    for (const index of [0, 1])
      await expect(fields.nth(index)).toHaveAttribute(
        "title",
        "Motion design, User research",
      );
  });

  for (const query of ["count=24", "count=300", "count=300&portal"]) {
    test(`the last line of the menu does not cover the highlight, ${query}`, async ({
      page,
    }) => {
      await page.goto(`/multi-select-names.html?${query}`);
      await page.getByRole("combobox").first().click();
      const summary = page.locator(".bx--list-box__menu-summary");
      await expect(summary).toBeVisible();

      for (let press = 0; press < 9; press += 1) {
        await page.keyboard.press("ArrowDown");
      }
      await expect(
        page.locator(".bx--list-box__menu-item--highlighted"),
      ).toContainText("auth-prod-dal-0003");
      const edges = await page.evaluate(() => {
        const edge = (selector: string) =>
          document.querySelector(selector)?.getBoundingClientRect();
        return {
          highlight: edge(".bx--list-box__menu-item--highlighted")?.bottom ?? 0,
          summary: edge(".bx--list-box__menu-summary")?.top ?? 0,
        };
      });
      expect(edges.highlight).toBeLessThanOrEqual(edges.summary + 0.5);
      await parity(page).toHold("axe", { include: "[role=listbox]" });
    });
  }
});
