import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
// A live region outside the toast has the same text for a moment.
const toast = (page: Page, text: string) =>
  page.locator(".bx--toast-notification").getByText(text);
const table = (page: Page) =>
  page.getByRole("region", { name: /^Resources in/ });
const details = (page: Page) =>
  page.getByRole("region", { name: /^Details of/ });
const search = (page: Page) => page.getByRole("searchbox");
const inTable = (page: Page, name: string) =>
  table(page).getByRole("link", { name, exact: true });

/** Checks that the tree, the table and the details show the same resource. */
async function expectPicked(page: Page, id: string, name: string) {
  await expect(row(page, id)).toHaveAttribute("aria-selected", "true");
  await expect(
    page
      .getByRole("tree", { name: "Resources" })
      .locator("[role=treeitem][aria-selected=true]"),
  ).toHaveCount(1);
  await expect(
    page.getByRole("region", { name: `Details of ${name}` }),
  ).toBeVisible();
}

test.describe("Resource explorer recipe", () => {
  test("three panes show one resource", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto("/resource-explorer.html");
    await expectPicked(
      page,
      "frankfurt/accounts/api/secrets.yaml",
      "secrets.yaml",
    );
    await parity(page).toHold("axe", { include: "#app" });

    // From the table, where the focus stays.
    await inTable(page, "service.yaml").click();
    await expectPicked(
      page,
      "frankfurt/accounts/api/service.yaml",
      "service.yaml",
    );
    await expect(inTable(page, "service.yaml")).toBeFocused();

    // The table changes, so its pane takes the focus.
    await inTable(page, "accounts").click();
    await expectPicked(page, "frankfurt/accounts", "accounts");
    await expect(
      page.getByRole("region", { name: "Resources in accounts" }),
    ).toBeFocused();

    // From the tree.
    await row(page, "frankfurt/payments").getByText("payments").click();
    await expectPicked(page, "frankfurt/payments", "payments");
    await expect(inTable(page, "payments-api")).toBeVisible();

    await page.keyboard.press("F8");
    await expectPicked(
      page,
      "frankfurt/payments/api/config-map.yaml",
      "config-map.yaml",
    );
    await expect(
      row(page, "frankfurt/payments/api/config-map.yaml"),
    ).toBeFocused();
    await expect(details(page)).toContainText("Late. The last update");
  });

  test("moves two files, and takes it back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto("/resource-explorer.html");
    const boxes = table(page).getByRole("row");
    await boxes.nth(1).locator("label").click();
    await boxes.nth(2).locator("label").click();
    await table(page)
      .getByRole("button", { name: "Move to", exact: true })
      .click();

    const dialog = page.getByRole("dialog", { name: "Move 2 resources" });
    await expect(
      dialog.getByRole("treeitem", { name: "Dallas" }),
    ).toBeFocused();
    const move = dialog.getByRole("button", { name: "Move", exact: true });
    await dialog.getByText("accounts-worker").click();
    await expect(move).toBeDisabled();
    await dialog.getByText("payments", { exact: true }).click();
    await move.click();

    await expect(toast(page, "2 resources moved to payments")).toBeVisible();
    await expect(inTable(page, "autoscaler.yaml")).toHaveCount(0);
    await expect(table(page)).toBeFocused();

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(inTable(page, "autoscaler.yaml")).toBeVisible();
    await expect(inTable(page, "config-map.yaml")).toBeVisible();
    await expectPicked(
      page,
      "frankfurt/accounts/api/secrets.yaml",
      "secrets.yaml",
    );
  });

  test("Escape goes from the tree to the search, and then clears it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1056, height: 800 });
    await page.goto("/resource-explorer.html");
    await search(page).fill("service");
    await expect(page.getByText(/^\d+ of 16$/)).toBeVisible();
    await search(page).press("Enter");
    await search(page).press("ArrowDown");
    const match = page.locator("[role=treeitem]:focus");
    await expect(match).toHaveCount(1);

    await match.press("Escape");
    await expect(search(page)).toBeFocused();
    await search(page).press("Escape");
    await expect(search(page)).toHaveValue("");
    await expect(
      row(page, "frankfurt/accounts/worker/service.yaml"),
    ).toHaveCount(0);
    await expect(
      row(page, "frankfurt/accounts/api/secrets.yaml"),
    ).toBeVisible();

    // In a name field, it only closes the field.
    await search(page).fill("service");
    await search(page).press("ArrowDown");
    await match.press("F2");
    await expect(page.getByRole("textbox", { name: /^Rename/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(match).toHaveCount(1);
  });

  test("a branch loads once for the tree and the table", async ({ page }) => {
    await page.setViewportSize({ width: 1056, height: 800 });
    await page.goto("/resource-explorer.html");
    await page.getByRole("button", { name: "Back to accounts-api" }).click();
    await inTable(page, "Resources").click();
    await inTable(page, "Tokyo").click();
    await expect(table(page)).toBeFocused();
    await expect(
      table(page).getByRole("button", { name: "Try again" }),
    ).toBeVisible();

    await table(page).getByRole("button", { name: "Try again" }).click();
    await expect(inTable(page, "payments")).toBeVisible();
    await expect(row(page, "tokyo/accounts")).toHaveCount(1);
  });

  test("a phone shows one pane, with the same changes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/resource-explorer.html");
    await expect(table(page)).toHaveCount(0);
    await row(page, "frankfurt/accounts/api/secrets.yaml")
      .getByText("secrets.yaml")
      .click();
    await expect(details(page)).toBeFocused();
    await expect(search(page)).toBeHidden();
    await details(page)
      .getByRole("button", { name: /^Back to/ })
      .click();
    await expect(
      row(page, "frankfurt/accounts/api/secrets.yaml"),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await parity(page).toHold("axe", { include: "#app" });

    await details(page).getByRole("button", { name: "Rename" }).click();
    const dialog = page.getByRole("dialog", { name: "Rename" });
    await dialog.getByRole("textbox").fill("service.yaml");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      dialog.getByText("service.yaml is already here"),
    ).toBeVisible();
    await dialog.getByRole("textbox").fill("tokens.yaml");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("region", { name: "Details of tokens.yaml" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      page.getByRole("region", { name: "Details of secrets.yaml" }),
    ).toBeVisible();

    await details(page).getByRole("button", { name: "Delete" }).click();
    await expect(toast(page, "secrets.yaml deleted")).toBeVisible();
    await expect(row(page, "frankfurt/accounts/api/secrets.yaml")).toHaveCount(
      0,
    );
    await expect(
      row(page, "frankfurt/accounts/api/service.yaml"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      row(page, "frankfurt/accounts/api/secrets.yaml"),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "accounts-api" }),
    ).toBeFocused();

    await page.getByRole("button", { name: "Next problem" }).click();
    await expect(details(page)).toBeFocused();
    await expect(details(page)).toContainText("Late. The last update");
    await details(page)
      .getByRole("button", { name: /^Back to/ })
      .click();

    await search(page).fill("payments-w");
    await page.getByText("Frankfurt / payments").click();
    await expect(
      row(page, "frankfurt/payments/worker/service.yaml"),
    ).toBeVisible();
  });
});
