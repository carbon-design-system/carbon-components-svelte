import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const field = (page: Page) => page.getByRole("button", { name: /^Period/ });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Period" });

async function openDialog(page: Page) {
  await page.goto("/date-range-picker.html");
  await field(page).click();
  await expect(dialog(page).getByLabel("From")).toBeVisible();
}

test.describe("DateRangePicker", () => {
  test("has the names beside two months, and shows the month of the last day second", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openDialog(page);
    const months = dialog(page).locator(".bx--date-picker__month-days");
    await expect(months).toHaveCount(2);
    await expect(months.nth(1)).toHaveAttribute("aria-label", "January 2027");

    const from = await dialog(page).getByLabel("From").boundingBox();
    const to = await dialog(page).getByLabel("To").boundingBox();
    const calendar = await dialog(page)
      .locator(".bx--date-picker__calendar")
      .boundingBox();
    if (!(from && to && calendar)) throw new Error("no layout");
    expect(from.y).toBe(to.y);
    expect(calendar.y).toBeGreaterThanOrEqual(from.y + from.height);
    expect(Math.abs(from.x - calendar.x - 4)).toBeLessThanOrEqual(1);
  });

  test("fits a phone, with one month and the names in a row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openDialog(page);
    await expect(
      dialog(page).locator(".bx--date-picker__month-days"),
    ).toHaveCount(1);
    const box = await dialog(page).boundingBox();
    if (!box) throw new Error("no dialog");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    const today = await dialog(page)
      .getByRole("button", { name: "Today" })
      .boundingBox();
    const custom = await dialog(page)
      .getByRole("button", { name: "Custom" })
      .boundingBox();
    expect(today?.y).toBe(custom?.y);
  });

  test("keeps Tab in the dialog, and Escape in the months goes back to the days first", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openDialog(page);
    await dialog(page).getByRole("button", { name: "Apply" }).focus();
    await page.keyboard.press("Tab");
    await expect(
      dialog(page).getByRole("button", { name: "Today" }),
    ).toBeFocused();

    await dialog(page)
      .locator(".bx--date-picker__heading-button")
      .first()
      .click();
    await expect(
      dialog(page).locator(".bx--date-picker__month-option").first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      dialog(page).locator(".bx--date-picker__month-days").first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(field(page)).toBeFocused();
  });

  test("a press outside closes without a change", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openDialog(page);
    await dialog(page).getByRole("button", { name: "Last month" }).click();
    await page.mouse.click(1000, 780);
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId("value")).toHaveText(
      '{"value":{"preset":"last-30"},"compare":true}',
    );
  });

  test("shows the days beside a name in full or not at all", async ({
    page,
  }) => {
    await page.goto("/date-range-picker.html?closed");
    const field = page.getByRole("button", {
      name: "Named Last 30 days Dec 3, 2026 – Jan 1, 2027",
    });
    // The name has the days for a screen reader, also while they are hidden.
    await expect(field).toBeVisible();
    const shown = await field.evaluate((button) => {
      const root = button.closest<HTMLElement>(".bx--date-range-picker");
      const line = button.querySelector(".bx--date-range-picker__value");
      const days = button.querySelector(".bx--date-range-picker__days");
      if (!(root && line && days)) return [];
      return [180, 240, 320, 360].map((width) => {
        root.style.inlineSize = `${width}px`;
        const { top } = days.getBoundingClientRect();
        if (top >= line.getBoundingClientRect().bottom) return "hidden";
        return days.scrollWidth > days.clientWidth ? "cut" : "full";
      });
    });
    expect(shown).toEqual(["hidden", "hidden", "hidden", "full"]);
    await expect(field).toBeVisible();
  });

  test("has no axe findings, open and closed", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openDialog(page);
    await parity(page).toHold("axe", { include: "#app" });
    await page.goto("/date-range-picker.html?closed");
    await parity(page).toHold("axe", { include: "#app" });
  });
});
