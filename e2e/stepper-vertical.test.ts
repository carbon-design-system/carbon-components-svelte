import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const list = (page: Page) => page.getByRole("button", { name: "First user" });
const count = (page: Page) => page.getByText("Step 1 of 4");
const refused = (page: Page) => page.getByRole("textbox", { name: "VAT" });

test.describe("Stepper vertical", () => {
  test("has the list from 42rem of its own width, and the count below", async ({
    page,
  }) => {
    await page.goto("/stepper-vertical.html?width=671");
    await expect(count(page)).toBeVisible();
    await expect(list(page)).toBeHidden();
    await page.goto("/stepper-vertical.html?width=672");
    await expect(list(page)).toBeVisible();
    await expect(count(page)).toBeHidden();
  });

  // The WebKit runner's Enter doesn't submit a form, not even a plain one.
  test("continues with Enter", async ({ page }) => {
    await page.goto("/stepper-vertical.html?step=2");
    await page.getByRole("textbox", { name: "Email" }).press("Enter");
    await expect(
      page.getByRole("heading", { name: "Check the answers" }),
    ).toBeFocused();
  });

  test("opens a refused step at its field @webkit", async ({ page }) => {
    await page.goto("/stepper-vertical.html?refuse&step=3");
    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("button", { name: "Open the account" }).click();
    await expect(refused(page)).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await refused(page).fill("SE556677889902");
    await page.getByRole("button", { name: "Save and return" }).click();
    await page.getByRole("button", { name: "Open the account" }).click();
    await expect(
      page.getByRole("heading", { name: "The account is open" }),
    ).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("keeps the count in view above the heading it moves to", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 300 });
    await page.goto("/stepper-vertical.html");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Account" })).toBeFocused();
    await expect(page.getByText("Step 2 of 4")).toBeInViewport();
  });
});
