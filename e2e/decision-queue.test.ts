import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const live = (page: Page) => page.getByRole("region", { name: "Decisions" });

test("goes through the queue with the keyboard @webkit", async ({ page }) => {
  await page.goto("/decision-queue.html");
  const answer = (name: RegExp) => live(page).getByRole("radio", { name });
  await answer(/^20418/).focus();
  await page.keyboard.press("ArrowDown");
  await expect(answer(/^20397/)).toBeChecked();
  await live(page).getByRole("button", { name: "Use" }).press("Enter");
  await expect(answer(/^One Suggested/)).toBeFocused();
  await live(page).getByRole("button", { name: "Later" }).press("Enter");
  // Nothing is suggested, so nothing is selected.
  await expect(answer(/^Dec 3/)).toBeFocused();
  await expect(answer(/^Dec 3/)).not.toBeChecked();
  await live(page)
    .getByRole("button", { name: "Which IBAN is right?" })
    .press("Enter");
  await expect(answer(/^NL20/)).toBeFocused();
});

test("shows the focus on a selected answer in high contrast", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/decision-queue.html");
  const tile = page.getByTestId("two").locator(".bx--tile--is-selected");
  const outline = () =>
    tile.evaluate((el) => {
      const { outlineOffset, outlineWidth } = getComputedStyle(el);
      return `${outlineWidth} ${outlineOffset}`;
    });
  const atRest = await outline();
  await page.getByTestId("two").getByRole("radio", { checked: true }).focus();
  expect(await outline()).not.toBe(atRest);
});

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/decision-queue.html");
  await parity(page).toHold("axe", { include: ["#app"] });
});
