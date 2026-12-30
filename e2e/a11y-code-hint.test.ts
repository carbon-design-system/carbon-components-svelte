import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("CodeHint a11y", () => {
  for (const [name, width] of [
    ["beside", 1200],
    ["below", 390],
  ] as const) {
    test(`has no detectable accessibility violations, with the description ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/code-hint.html");
      await page.getByRole("button", { name: "Go to pool" }).click();
      await page.keyboard.type(".");
      await expect(page.getByRole("option").first()).toBeVisible();
      await parity(page).toHold("axe", {
        include: ["#app", "[data-floating-portal]"],
      });
    });
  }
});
