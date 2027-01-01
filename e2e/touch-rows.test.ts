import { expect, test } from "statius/test";

test.describe("touch rows", () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 900 } });

  test("an option and a menu item are 44px high for a finger", async ({
    page,
  }) => {
    await page.goto("/touch-rows.html");
    await expect(page.getByRole("menuitem", { name: "Paste" })).toBeVisible();
    const heights = (selector: string) =>
      page
        .locator(selector)
        .evaluateAll((nodes) =>
          nodes.map((node) => Math.round(node.getBoundingClientRect().height)),
        );
    const rows = await heights('[role="option"], [role="menuitem"]');
    expect(rows).toHaveLength(22);
    expect([...new Set(rows)]).toEqual([44]);

    await page.getByRole("combobox", { name: "Search" }).click();
    await expect(
      page.getByRole("option", { name: "Long Beach" }),
    ).toBeVisible();
    expect(await heights(".bx--search-menu-item")).toEqual([44, 44]);
  });

  for (const name of ["Servers", "Servers in rows of 32px"]) {
    test(`${name}: a windowed list goes by the same height`, async ({
      page,
    }) => {
      await page.goto("/touch-rows.html");
      const field = page.getByRole("combobox", { name, exact: true });
      await field.click();
      await field.press("ArrowUp");
      const last = page.getByRole("option", { name: "Server 400" });
      await expect(last).toBeInViewport({ ratio: 1 });
      const menu = page.getByRole("listbox", { name, exact: true });
      expect(await menu.evaluate((node) => node.scrollHeight)).toBe(400 * 44);
    });
  }
});
