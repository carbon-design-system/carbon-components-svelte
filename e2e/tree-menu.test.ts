import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const button = (page: Page, name: string) =>
  page.getByRole("button", { name: `Actions for ${name}` });
const menu = (page: Page, name: string) =>
  page.getByRole("menu", { name: `Actions for ${name}` });
const last = (page: Page) => page.getByTestId("last");

for (const mode of ["recursive", "virtual"]) {
  test(`one menu opens from a button, a right-click and Shift+F10 (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-menu.html?mode=${mode}`);

    await row(page, "ledger").hover();
    await button(page, "ledger").click();
    await expect(menu(page, "ledger")).toBeVisible();
    await expect(button(page, "ledger")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.keyboard.press("Escape");
    await expect(button(page, "ledger")).toBeFocused();
    await expect(button(page, "ledger")).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    await row(page, "secrets").click({ button: "right" });
    await expect(menu(page, "secrets.yaml")).toBeVisible();
    // The active row stays as it is.
    await expect(row(page, "config")).toHaveAttribute("aria-current", "true");
    await page.getByRole("menuitem", { name: "Move to" }).click();
    await expect(last(page)).toHaveText("move secrets");
    await expect(row(page, "secrets")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });
    await expect(page.locator("[role='menu']")).toHaveCount(1);
  });

  test(`shortcuts run for the row with focus while the menu is closed (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-menu.html?mode=${mode}`);
    await row(page, "schedule").focus();
    await page.keyboard.press("Delete");
    await expect(last(page)).toHaveText("delete schedule");

    await page.keyboard.press("ArrowDown");
    await expect(row(page, "secrets")).toBeFocused();
    // Disabled in its menu.
    await page.keyboard.press("Delete");
    await expect(last(page)).toHaveText("delete schedule");

    await page.keyboard.press("F2");
    await page.keyboard.type("keys");
    await page.keyboard.press("Enter");
    await expect(last(page)).toHaveText("rename secrets keys.yaml");
  });

  test(`Tab goes from the row to its button alone (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-menu.html?mode=${mode}`);
    for (const [id, name] of [
      ["schedule", "settlement-schedule.yaml"],
      ["docs", "Runbook"],
    ]) {
      await row(page, id).focus();
      await page.keyboard.press("Tab");
      await expect(button(page, name)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(menu(page, name)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(button(page, name)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("[role='tree'] :focus")).toHaveCount(0);
    }
    await expect(page).not.toHaveURL(/#runbook/);
  });
}

test("renaming from the menu puts the focus in the name", async ({ page }) => {
  await page.goto("/tree-menu.html");
  await button(page, "config-map.yaml").click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await expect(row(page, "config").getByRole("textbox")).toBeFocused();
});

test("the button isn't part of the row's name", async ({ page }) => {
  await page.goto("/tree-menu.html");
  await row(page, "schedule").focus();
  await expect(
    page.getByRole("treeitem", {
      name: "settlement-schedule.yaml , 3 days",
      exact: true,
    }),
  ).toHaveCount(1);
});

for (const query of ["", "&rtl"]) {
  test(`one level at a time has a button on each row and its branch${query}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto(`/tree-menu.html?levels${query}`);
    const heading = page.locator(".bx--tree-levels__heading");
    await expect(heading).toHaveText("accounts 4");
    await button(page, "accounts").click();
    await page.getByRole("menuitem", { name: "Move to" }).click();
    await expect(last(page)).toHaveText("move accounts");

    // The badge goes away before the name wraps.
    const text = await page.evaluate(() =>
      ["config", "schedule"].map((id) => {
        const row = document.querySelector(`[data-tree-row-id="${id}"]`);
        const name = row?.querySelector("bdi")?.getClientRects().length;
        const badge = row?.querySelector(".bx--tree-levels__badge");
        if (!badge?.lastChild) return null;
        const range = document.createRange();
        range.selectNodeContents(badge);
        const isShown =
          range.getBoundingClientRect().top <
          badge.getBoundingClientRect().bottom;
        return { name, isShown };
      }),
    );
    expect(text).toEqual([
      { name: 1, isShown: true },
      { name: 1, isShown: false },
    ]);

    await page.getByRole("button", { name: "Back to Resources" }).click();
    await button(page, "accounts").click();
    await expect(menu(page, "accounts")).toBeVisible();
    await expect(heading).toHaveText("Resources 3");
    await parity(page).toHold("axe", { include: "#app" });
    await page.keyboard.press("Escape");
    await expect(button(page, "accounts")).toBeFocused();
    await expect(button(page, "legacy")).toHaveCount(0);
  });
}
