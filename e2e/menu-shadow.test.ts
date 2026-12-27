import { expect, test } from "./helpers/host";

test.describe("menu shadow", () => {
  for (const direction of ["bottom", "top"] as const) {
    for (const [role, name, menu] of [
      ["button", `Versions ${direction}`, "menu"],
      ["combobox", `In place ${direction}`, "listbox"],
      ["combobox", `In a portal ${direction}`, "listbox"],
    ] as const) {
      test(`${name}: falls away from the trigger, not on it`, async ({
        page,
      }) => {
        await page.goto("/menu-shadow.html");
        await page.getByRole(role, { name }).click();
        await expect(page.getByRole(menu)).toBeVisible();

        const reach = await page.getByRole(menu).evaluate((node) => {
          const [, y, blur, spread] = (
            getComputedStyle(node).boxShadow.match(/-?[\d.]+px/g) ?? []
          ).map(Number.parseFloat);
          return { above: blur + spread - y, below: blur + spread + y };
        });
        const [on, away] =
          direction === "bottom"
            ? [reach.above, reach.below]
            : [reach.below, reach.above];
        expect(on).toBeLessThanOrEqual(0);
        expect(away).toBeGreaterThan(4);
      });
    }
  }
});
