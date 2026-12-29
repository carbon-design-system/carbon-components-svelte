import type { Page } from "statius/test";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";
import { parity } from "./helpers/parity";

const NOW = "2026-11-06T17:30:00Z";

const trigger = (page: Page) =>
  page.getByRole("button", { name: /^Time range/ });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const field = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true });

async function open(page: Page, query = `now=${NOW}&tz=America/New_York`) {
  await page.goto(`/time-range-picker.html?${query}`);
  await expect(trigger(page)).toBeVisible();
}

test.describe("TimeRangePicker", () => {
  test("keeps focus in the panel in a box that clips it", async ({ page }) => {
    await open(page);
    await trigger(page).evaluate((node) => {
      const box = node.closest<HTMLElement>(
        ".bx--time-range-picker",
      )?.parentElement;
      if (box) box.style.cssText = "overflow: hidden; block-size: 40px";
    });
    await trigger(page).click();
    await expect(
      page
        .locator(".bx--popover--portal .bx--time-range-picker__range")
        .first(),
    ).toBeVisible();
    await expect(button(page, "Last 15 minutes")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button(page, "Last 15 minutes")).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
  });

  test("works from the keyboard alone", async ({ page }) => {
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(button(page, "Last 15 minutes")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("value")).toHaveText("now-6h..now");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(trigger(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(button(page, "Last 6 hours")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test("tabs through the panel in reading order and applies with Enter", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "Safari's Tab skips buttons");
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    await expect(button(page, "Last 15 minutes")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(field(page, "From")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("last 2 hours");
    await page.keyboard.press("Tab");
    await expect(field(page, "From")).toHaveValue("now-2h");
    await expect(field(page, "To")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, "Change")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, "Apply")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("value")).toHaveText("now-2h..now");
  });

  test("reads typed times across the spring-forward gap", async ({ page }) => {
    // Sunday March 8, 2026: clocks in New York skip 02:00 to 03:00.
    await open(page, "now=2026-03-08T15:00:00Z&tz=America/New_York");
    await trigger(page).click();
    await field(page, "From").fill("01:30");
    await field(page, "To").fill("03:30");
    await button(page, "Apply").click();
    // 01:30 EST to 03:30 EDT is one hour.
    await expect(page.getByTestId("value")).toHaveText(
      "2026-03-08T06:30:00.000Z..2026-03-08T07:30:00.000Z",
    );
  });

  test("chooses another time zone without closing the panel", async ({
    page,
  }) => {
    await open(
      page,
      `now=${NOW}&tz=America/New_York&from=2026-11-06T14:00:00.000Z&to=2026-11-06T17:30:00.000Z`,
    );
    await trigger(page).click();
    await button(page, "Change").click();
    await page.getByRole("combobox", { name: "Time zone" }).click();
    await page.keyboard.type("berlin");
    await page.getByRole("option", { name: /Berlin/ }).click();
    await expect(field(page, "From")).toHaveValue("2026-11-06 15:00");
    await button(page, "Apply").click();
    await expect(page.getByTestId("zone")).toHaveText("Europe/Berlin");
    await expect(page.getByTestId("value")).toHaveText(
      "2026-11-06T14:00:00.000Z..2026-11-06T17:30:00.000Z",
    );
  });

  test("refreshes on the interval chosen in the menu", async ({ page }) => {
    await open(page, `now=${NOW}&tz=UTC&intervals=1`);
    await page.getByRole("button", { name: /^Refresh/ }).click();
    await page.getByRole("menuitemradio", { name: "1 second" }).click();
    await expect(page.getByTestId("interval")).toHaveText("1");
    await expect(page.getByTestId("refreshes")).toHaveText("2");
  });

  test("the refresh menu is as wide as its button", async ({ page }) => {
    await open(page, `now=${NOW}&tz=UTC&every=10`);
    const refresh = page.getByRole("button", { name: /^Refresh/ });
    await refresh.click();
    const [from, menu] = await Promise.all([
      refresh.boundingBox(),
      page.getByRole("menu").boundingBox(),
    ]);
    expect(Math.abs(menu!.width - from!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(menu!.x - from!.x)).toBeLessThanOrEqual(1);
  });

  for (const width of [320, 360, 390]) {
    test(`shows the whole name of the range at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 720 });
      await open(page, `now=${NOW}&tz=UTC&every=10`);
      await parity(page).toHold("overflow");
      const cut = await trigger(page)
        .getByText("Last 15 minutes")
        .evaluate((el) => {
          const box = el.closest(".bx--time-range-picker__text")!;
          return box.scrollWidth - box.clientWidth;
        });
      expect(cut).toBe(0);
    });
  }

  test("mirrors the arrows and keeps the other icons in right-to-left", async ({
    page,
  }) => {
    await open(page);
    await setDirection(page, "rtl");
    const back = button(page, "Back");
    const box = await back.boundingBox();
    const middle = await trigger(page).boundingBox();
    expect(box!.x).toBeGreaterThan(middle!.x);
    await expect(back.locator("svg")).toHaveCSS(
      "transform",
      "matrix(-1, 0, 0, 1, 0, 0)",
    );
    await expect(button(page, "Zoom out").locator("svg")).toHaveCSS(
      "transform",
      "none",
    );
  });

  test("forced colors mark the current quick range and keep one ring", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await open(page);
    await trigger(page).click();
    await expect(button(page, "Last 15 minutes")).toHaveCSS(
      "background-color",
      await cssColor(page, "Highlight"),
    );
    await parity([page.getByRole("dialog")]).toHold("ring");
  });
});
