import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ToolbarViews", () => {
  test("has no axe violations with changes and with its dialog", async ({
    page,
  }) => {
    await page.goto("/toolbar-views.html?view=q4&changed");
    await expect(page.getByRole("button", { name: "Reset" })).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
    await page.getByRole("button", { name: "View actions" }).click();
    await page.getByRole("menuitem", { name: "Save as new view" }).click();
    await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
    await parity(page).toHold("axe", { include: ".bx--modal.is-visible" });
  });

  test("starts the name where the text of the cells does", async ({ page }) => {
    await page.goto("/toolbar-views.html");
    const lefts = await page.evaluate(() =>
      [".bx--toolbar-views .bx--list-box__label", "tbody td"].map(
        (selector) => {
          const range = document.createRange();
          const node = document.querySelector(selector);
          if (node) range.selectNodeContents(node);
          return Math.round(range.getBoundingClientRect().left);
        },
      ),
    );
    expect(lefts[0]).toBe(lefts[1]);
  });

  test("fits on one row at 320px, with a long name", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    await page.goto("/toolbar-views.html?view=q4&changed&long");
    const toolbar = page.locator(".bx--table-toolbar");
    await expect(toolbar).toBeVisible();
    const fits = await toolbar.evaluate((node) => {
      const edge = node.getBoundingClientRect().right + 1;
      return [...node.querySelectorAll("button, [role=combobox]")]
        .filter((control) => control.getClientRects().length > 0)
        .every((control) => control.getBoundingClientRect().right <= edge);
    });
    expect(fits).toBe(true);
    await expect(page.getByRole("button", { name: "Reset" })).toBeHidden();
  });

  test("keeps the start of a cut Latin name in a right-to-left page", async ({
    page,
  }) => {
    await page.goto("/toolbar-views.html");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await page.locator(".bx--toolbar-views [role=combobox]").click();
    const name = page.locator(".bx--toolbar-views__name").first();
    const isStartShown = await name.evaluate((node) => {
      node.textContent =
        "Quarter 4 review for the finance committee and the board, December";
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
