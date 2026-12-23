import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const PHONE = { width: 390, height: 640 };
const DESKTOP = { width: 1056, height: 640 };

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const heading = (page: Page) => page.locator(".bx--tree-levels__heading");
const back = (page: Page, name: string) =>
  page.getByRole("button", { name: `Back to ${name}` });
const events = (page: Page) => page.getByTestId("events");

test.beforeEach(async ({ page }) => {
  await page.setViewportSize(PHONE);
});

test("a tap goes into a branch, and back to its row", async ({ page }) => {
  await page.goto("/tree-levels.html");
  await expect(heading(page)).toHaveText("Resources 22");
  await expect(page.getByRole("tree")).toHaveCount(0);

  await row(page, "accounts").click();
  await expect(heading(page)).toHaveText("accounts 5");
  await expect(heading(page)).toBeFocused();
  await expect(events(page)).toHaveText("toggle accounts true, level accounts");
  await parity(page).toHold("axe", { include: "#app" });

  await row(page, "payments").click();
  await row(page, "secrets").click();
  await expect(row(page, "secrets")).toHaveAttribute("aria-current", "true");
  await expect(events(page)).toHaveText(/select secrets$/);

  await back(page, "accounts").click();
  await expect(row(page, "payments")).toBeFocused();
  await back(page, "Resources").click();
  await expect(row(page, "accounts")).toBeFocused();
  await expect(page.getByTestId("expanded")).toHaveText("accounts, payments");
});

test("a level above comes back at the place it was scrolled to", async ({
  page,
}) => {
  await page.goto("/tree-levels.html");
  await row(page, "team-19").click();
  await expect(heading(page)).toHaveText("team-19 1");
  await expect(heading(page)).toBeInViewport();

  await back(page, "Resources").click();
  await expect(row(page, "team-19")).toBeFocused();
  await expect(row(page, "team-19")).toBeInViewport();
});

test("the menu goes to any level above", async ({ page }) => {
  await page.goto("/tree-levels.html?active=deep");
  await expect(heading(page)).toHaveText("region-11 1");
  await expect(row(page, "deep")).toHaveAttribute("aria-current", "true");

  await page.getByRole("button", { name: "All levels above" }).click();
  await page.getByRole("menuitem", { name: "region-3" }).click();
  await expect(heading(page)).toHaveText("region-3 1");
  await expect(row(page, "region-4")).toBeFocused();
});

test("Details picks the branch, and a branch can be empty", async ({
  page,
}) => {
  await page.goto("/tree-levels.html");
  await row(page, "accounts").click();
  await page.getByRole("button", { name: "Details" }).click();
  await expect(events(page)).toHaveText(/select accounts$/);
  await expect(heading(page)).toHaveText("accounts 5");

  await row(page, "empty").click();
  await expect(page.getByText("Empty", { exact: true })).toBeVisible();
});

for (const query of ["", "&virtual"]) {
  test(`a wide page shows the tree with the same branches open${query}`, async ({
    page,
  }) => {
    await page.goto(`/tree-levels.html?active=secrets${query}`);
    await expect(heading(page)).toHaveText("payments-core 3");
    await back(page, "accounts").click();

    await page.setViewportSize(DESKTOP);
    await expect(page.getByRole("tree")).toBeVisible();
    await expect(row(page, "accounts")).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    // The new tree takes the keys.
    await page.getByText("Resources").first().click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await expect(row(page, "payments")).toBeFocused();

    // Nothing else was picked, so the level is the one it had.
    await page.setViewportSize(PHONE);
    await expect(heading(page)).toHaveText("accounts 5");
  });
}

test("showNode and levelId change the level", async ({ page }) => {
  await page.goto("/tree-levels.html");
  await page.getByRole("button", { name: "Show secrets" }).click();
  await expect(heading(page)).toHaveText("payments-core 3");
  await expect(row(page, "secrets")).toBeFocused();

  await page.getByRole("button", { name: "To the top" }).click();
  await expect(heading(page)).toHaveText("Resources 22");
});
