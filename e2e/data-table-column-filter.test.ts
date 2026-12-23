import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/data-table-column-filter.html");
});

const menuButton = (page: Page, column: string) =>
  page.getByRole("button", { name: new RegExp(`^${column} column`) });
const form = (page: Page) => page.getByRole("form");

async function open(page: Page, column: string) {
  await page
    .getByRole("columnheader", { name: new RegExp(`^${column}`) })
    .hover();
  await menuButton(page, column).click();
  await page.getByRole("menuitem", { name: /filter/i }).click();
  await expect(form(page)).toBeVisible();
}

for (const column of ["Supplier", "Requester", "Ordered", "Amount, USD"]) {
  test(`the ${column} filter has no detectable accessibility violations`, async ({
    page,
  }) => {
    await open(page, column);
    await expect(form(page).locator("input").first()).toBeFocused();
    await parity(page).toHold("axe", { include: ".bx--table-column-filter" });
  });
}

test("picks the end of a range in the calendar, then clears the dates", async ({
  page,
}) => {
  await open(page, "Ordered");
  await form(page).getByLabel("December 9, 2026").click();
  await expect(page.getByRole("textbox", { name: "To" })).toHaveValue(
    "2026-12-09",
  );
  await form(page).getByRole("button", { name: "Apply" }).click();
  await expect(
    page.getByText("Ordered: Dec 1, 2026 to Dec 9, 2026"),
  ).toBeVisible();
  await expect(menuButton(page, "Ordered")).toBeFocused();

  await open(page, "Ordered");
  await page.getByRole("textbox", { name: "To" }).fill("");
  await page.getByRole("textbox", { name: "From" }).fill("");
  await form(page).getByRole("button", { name: "Apply" }).click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByText(/^Ordered: /)).toHaveCount(0);
});

test("a click outside closes the form, and leaves focus on a field clicked", async ({
  page,
}) => {
  await open(page, "Requester");
  await page.getByLabel("Requester contains").fill("Ana");
  await page.getByRole("cell", { name: "PO-48207" }).click();
  await expect(form(page)).toBeHidden();
  await expect(menuButton(page, "Requester")).toBeFocused();
  await expect(page.getByText("3 of 8 rows").first()).toBeVisible();

  await open(page, "Requester");
  await expect(page.getByLabel("Requester contains")).toHaveValue("");
  await page.getByRole("searchbox", { name: "Search" }).click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole("searchbox", { name: "Search" })).toBeFocused();
});

test("a filtered column shows its button without hover", async ({ page }) => {
  await page.mouse.move(0, 0);
  await expect(menuButton(page, "Status")).toHaveCSS("opacity", "1");
  await expect(menuButton(page, "Supplier")).toHaveCSS("opacity", "0");
});
