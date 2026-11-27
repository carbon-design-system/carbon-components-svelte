import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { setDirection, setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

async function open(page: Page) {
  await page.goto(
    "/time-range-picker.html?now=2026-11-06T17:30:00Z&tz=America/New_York",
  );
  await page.getByRole("button", { name: /^Time range/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

test.describe("TimeRangePicker a11y", () => {
  test("closed, and in each state of the bar", async ({ page }) => {
    await page.goto("/time-range-picker-states.html");
    await expect(
      page.getByRole("button", { name: /^Time range/ }).first(),
    ).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  for (const theme of ["white", "g100"]) {
    test(`open, with the time zone field and an error, in ${theme}`, async ({
      page,
    }) => {
      await open(page);
      await setTheme(page, theme);
      await parity(page).toHold("axe", { include: "#app" });

      await page.getByRole("button", { name: "Change" }).click();
      await expect(
        page.getByRole("combobox", { name: "Time zone" }),
      ).toBeFocused();
      await page.getByLabel("From", { exact: true }).fill("now-");
      await page.getByLabel("To", { exact: true }).focus();
      await expect(page.getByLabel("From", { exact: true })).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("open, in a right-to-left page", async ({ page }) => {
    await open(page);
    await setDirection(page, "rtl");
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("the refresh menu", async ({ page }) => {
    await page.goto("/time-range-picker.html?every=10");
    await page.getByRole("button", { name: /^Refresh/ }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
