import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const OPEN_CALENDAR =
  ".bx--date-picker__calendar.bx--date-picker__calendar--open";

async function open(page: Page, layer: "dialog" | "popover") {
  await page.goto("/date-picker-top-layer.html");
  await page.getByTestId(`open-${layer}`).click();
  const container = page.getByTestId(`native-${layer}`);
  await expect(container).toBeVisible();
  return container;
}

for (const layer of ["dialog", "popover"] as const) {
  test(`portalMenu calendar opens inside the ${layer}, next to its input`, async ({
    page,
  }) => {
    const container = await open(page, layer);
    const input = page.getByTestId(`${layer}-date-picker-portal-input`);
    await input.click();

    const calendar = container.locator(OPEN_CALENDAR);
    await expect(calendar).toBeVisible();
    await expect(calendar.locator("..")).toHaveAttribute(
      "data-testid",
      `native-${layer}`,
    );
    await expect(calendar).toHaveCSS("position", "fixed");

    // Immediately above or below the input, not offset by the dialog's top,
    // which is the bug in #2881.
    const [inputBox, calendarBox] = await Promise.all([
      input.boundingBox(),
      calendar.boundingBox(),
    ]);
    if (!inputBox || !calendarBox) throw new Error("no layout");
    const below = Math.abs(calendarBox.y - (inputBox.y + inputBox.height));
    const above = Math.abs(calendarBox.y + calendarBox.height - inputBox.y);
    expect(Math.min(below, above)).toBeLessThan(32);
  });

  test(`clicking inside the calendar in the ${layer} keeps it open`, async ({
    page,
  }) => {
    const container = await open(page, layer);
    await page.getByTestId(`${layer}-date-picker-portal-input`).click();
    const calendar = container.locator(OPEN_CALENDAR);
    await expect(calendar).toBeVisible();

    // The calendar is portaled outside the input's tree, and a press on the
    // month navigation must not read as one outside the picker.
    await calendar.locator(".bx--date-picker__month-nav").click();
    await expect(calendar).toBeVisible();
  });
}

test("calendar cut off by a box moves into the dialog on every open", async ({
  page,
}) => {
  const dialog = await open(page, "dialog");
  const input = page.getByTestId("dialog-date-picker-clipped-input");
  const calendar = dialog.locator(OPEN_CALENDAR);
  const parentTag = () =>
    calendar.evaluate((el) => el.parentElement?.tagName.toLowerCase());

  for (let i = 0; i < 2; i++) {
    await input.click();
    await expect(calendar).toBeVisible();
    expect(await parentTag()).toBe("dialog");
    await page.keyboard.press("Escape");
    await expect(calendar).toHaveCount(0);
    await expect(dialog).toBeVisible();
  }
});

test("clicking the page outside the popover closes the calendar", async ({
  page,
}) => {
  const popover = await open(page, "popover");
  await page.getByTestId("popover-date-picker-portal-input").focus();

  // No `.open` filter: locator must still resolve after the calendar closes.
  const calendar = popover.locator(".bx--date-picker__calendar");
  await expect(calendar).toHaveClass(/open/);

  // Non-modal popover: click a viewport corner, away from the popover and
  // page triggers.
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("expected a viewport size");
  await page.mouse.click(viewport.width - 5, viewport.height - 5);
  await expect(calendar).not.toHaveClass(/open/);
});
