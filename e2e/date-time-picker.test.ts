import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const date = (page: Page, id: string) => page.locator(`#${id}`);
const time = (page: Page, id: string) => page.locator(`#${id}-time`);

async function box(page: Page, selector: string) {
  const found = await page.locator(selector).boundingBox();
  if (!found) throw new Error(`no layout for ${selector}`);
  return found;
}

test.describe("DateTimePicker", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/date-time-picker.html");
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await parity(page).toHold("axe", { include: "#app" });
  });

  for (const width of [1000, 320])
    test(`has the time beside the date at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const day = await box(page, "#starts");
      const clock = await box(page, "#starts-time");
      expect(day.width).toBe(152);
      expect(clock.x).toBe(day.x + day.width + 1);
      expect([clock.y, clock.height]).toEqual([day.y, day.height]);
      const field = await box(
        page,
        ".bx--date-time-picker__field:has(#before)",
      );
      const end = await box(page, "#before-time");
      expect(end.x + end.width).toBe(field.x + field.width);
    });

  test("shows the whole date and time beside a status icon that fits", async ({
    page,
  }) => {
    const cut = (input: HTMLInputElement) =>
      input.scrollWidth - input.clientWidth;
    for (const width of [304, 384]) {
      await page.setViewportSize({ width, height: 800 });
      for (const id of ["before", "warn", "korean"]) {
        expect(await date(page, id).evaluate(cut), id).toBe(0);
        expect(await time(page, id).evaluate(cut), id).toBe(0);
        const field = page.locator(`.bx--date-time-picker:has(#${id})`);
        const icon = field.locator(".bx--text-input__invalid-icon");
        await expect(icon).toHaveCSS("width", width === 304 ? "0px" : "16px");
        const inMessage = field.locator(".bx--date-time-picker__message-icon");
        if (id === "before") await expect(inMessage).toHaveCount(0);
        else {
          await expect(inMessage).toHaveCSS(
            "width",
            width === 304 ? "16px" : "0px",
          );
        }
      }
    }
  });

  test("shares its lines with the other field of a row", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    const day = await box(page, "#send");
    const other = await box(page, "#title");
    expect(day.y).toBe(other.y);
  });

  test("keeps a list wider than the time inside the field", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await time(page, "ends").click();
    await page.keyboard.press("ArrowDown");
    const clock = await box(page, "#ends-time");
    const list = await box(page, ".bx--time-picker__menu");
    expect(list.width).toBeGreaterThanOrEqual(clock.width);
    expect(list.x + list.width).toBe(clock.x + clock.width);
  });

  test("goes to the time after a click on a day, and asks for it", async ({
    page,
  }) => {
    await date(page, "send").click();
    await page
      .locator(".bx--date-picker__calendar--open .bx--date-picker__day--today")
      .click();
    await expect(time(page, "send")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Enter a time")).toBeVisible();
    await expect(date(page, "send")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("has one outline around an error of both halves", async ({ page }) => {
    const outline = (half: "date" | "time", id: string) =>
      (half === "date" ? date(page, id) : time(page, id)).evaluate(
        (input) => getComputedStyle(input).outlineColor,
      );
    const around = (id: string) =>
      page
        .locator(
          `.bx--date-time-picker:has(#${id}) .bx--date-time-picker__field`,
        )
        .evaluate((field) => getComputedStyle(field, "::after").outlineStyle);
    expect(await around("before")).toBe("solid");
    expect(await outline("time", "before")).toBe(
      await outline("date", "before"),
    );
    expect(await around("fluid-before")).toBe("solid");
    expect(await around("starts")).toBe("none");
  });
});
