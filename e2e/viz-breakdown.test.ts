import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz breakdown", () => {
  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/viz-breakdown.html");
    await expect(page.getByTestId("bill")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("shows one column at a time where there is less room", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto("/viz-breakdown.html");
    const bill = page.getByTestId("bill");

    await expect(bill.getByRole("list")).toHaveCount(1);
    await bill.getByRole("button", { name: "Back to Service" }).click();

    const picked = bill.getByRole("button", { name: "Servers" });
    await expect(bill.getByRole("list")).toHaveAccessibleName(
      "November: Service",
    );
    await picked.click();

    // The next column takes the place of this one, and the focus with it.
    await expect(bill.getByRole("list")).toHaveAccessibleName(
      "Servers: Region",
    );
    await expect(bill.getByRole("button", { name: "Frankfurt" })).toBeFocused();

    await page.keyboard.press("ArrowLeft");
    await expect(bill.getByRole("list")).toHaveAccessibleName(
      "November: Service",
    );
    await expect(bill.getByRole("list").locator(":focus")).toHaveCount(1);
  });

  test("swaps the arrow keys in right-to-left", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto("/viz-breakdown.html?rtl");
    const madrid = page.getByRole("button", { name: "Madrid" });

    await madrid.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("button", { name: "Log storage" }),
    ).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("button", { name: "Madrid" })).toBeFocused();
  });
});
