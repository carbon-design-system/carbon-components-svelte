import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("UnsavedChangesPrompt save", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/unsaved-changes-save.html");
    await page.getByLabel("Time zone").fill("Europe/Paris");
  });

  test("saves, then leaves", async ({ page }) => {
    await page.getByRole("button", { name: "Open reports" }).click();
    const prompt = page.getByRole("alertdialog");
    await expect(
      prompt.getByRole("button", { name: "Keep editing" }),
    ).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await prompt.getByRole("button", { name: "Save and leave" }).click();
    await expect(prompt.getByText("Saving")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Reports" })).toBeVisible();
    await expect(prompt).toBeHidden();
  });

  test("goes to the first error when the save is refused", async ({ page }) => {
    const keep = page.getByLabel("Keep reports for");
    await keep.fill("900");
    await page.getByRole("button", { name: "Open reports" }).click();
    await page.getByRole("button", { name: "Save and leave" }).click();

    await expect(page.getByRole("alertdialog")).toBeHidden();
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect(keep).toBeFocused();
  });

  for (const { width, order } of [
    { width: 800, order: "in a row, with Save and leave last" },
    { width: 400, order: "stacked, with Save and leave first" },
  ]) {
    test(`the buttons are ${order} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.getByRole("button", { name: "Open reports" }).click();
      const names = ["Keep editing", "Discard", "Save and leave"];
      const boxes = await Promise.all(
        names.map((name) => page.getByRole("button", { name }).boundingBox()),
      );
      const [keep, discard, save] = boxes.map(
        (box) => box ?? { x: 0, y: 0, width: 0, height: 0 },
      );

      if (width === 400) {
        expect(save.width).toBeGreaterThan(width - 4);
        expect(save.y).toBeLessThan(discard.y);
        expect(discard.y).toBeLessThan(keep.y);
      } else {
        expect(keep.x).toBeLessThan(discard.x);
        expect(discard.x).toBeLessThan(save.x);
        expect(Math.abs(save.width - keep.width)).toBeLessThan(2);
      }
    });
  }
});
