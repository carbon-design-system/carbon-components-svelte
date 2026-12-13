import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

// Axe reads the color of the box as it fades in, so wait for the entrance.
async function settleMotion(page: Page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
}

test.describe("Dialog a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/dialog.html");

    await page.getByTestId("open-modal").click();
    await expect(page.getByTestId("modal-focus-target")).toBeVisible();
    await settleMotion(page);

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    // Native <dialog> closes on Escape by default; close the modal before
    // opening the non-modal one, since a modal dialog blocks interaction
    // with everything outside it.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("modal-focus-target")).toBeHidden();

    await page.getByTestId("open-non-modal").click();
    await expect(page.getByText("Non-modal content")).toBeVisible();
    await settleMotion(page);

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
