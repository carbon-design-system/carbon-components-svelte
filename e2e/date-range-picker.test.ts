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

  // Without names, so that nothing else keeps the dialog wide.
  test("shows whole dates and the whole calendar on a small phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/date-range-picker.html?plain");
    await field(page).click();
    await expect(dialog(page).getByLabel("From")).toBeVisible();

    const layout = () =>
      dialog(page).evaluate((node) => {
        const box = (selector: string) =>
          node.querySelector(selector)?.getBoundingClientRect() ??
          new DOMRect();
        const panel = box(".bx--date-range-picker__panel");
        const calendar = box(".bx--date-picker__calendar");
        const inputs = [
          ...node.querySelectorAll<HTMLInputElement>(".bx--date-picker__input"),
        ];
        const [from, to] = inputs.map(
          (input) => input.getBoundingClientRect().top,
        );
        return {
          panel: panel.width,
          calendarFits:
            calendar.left >= panel.left && calendar.right <= panel.right,
          cutDates: inputs.filter(
            (input) => input.scrollWidth > input.clientWidth,
          ).length,
          stacked: to > from,
        };
      });
    for (const width of [320, 352, 360, 320]) {
      await page.setViewportSize({ width, height: 760 });
      await expect.poll(layout, `${width}px`).toEqual({
        panel: width - 32,
        calendarFits: true,
        cutDates: 0,
        stacked: width < 360,
      });
    }
  });

  for (const query of ["plain", "names"]) {
    test(`shows two months only where the dialog has room for them (${query})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 631, height: 900 });
      await page.goto(`/date-range-picker.html?${query}`);
      await field(page).click();
      await expect(dialog(page).getByLabel("From")).toBeVisible();

      const layout = () =>
        dialog(page).evaluate((node) => {
          const panel = node
            .querySelector(".bx--date-range-picker__panel")
            ?.getBoundingClientRect();
          const months = [
            ...node.querySelectorAll(".bx--date-picker__month-days"),
          ].map((month) => month.getBoundingClientRect());
          return {
            months: months.length,
            inside: months.every(
              ({ left, right }) =>
                !!panel && left >= panel.left && right <= panel.right,
            ),
          };
        });
      for (const width of [631, 632, 1055, 1056, 632, 631, 600, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await expect
          .poll(layout, `${width}px`)
          .toEqual({ months: width < 632 ? 1 : 2, inside: true });
      }
    });
  }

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
