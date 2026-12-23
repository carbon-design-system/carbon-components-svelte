import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const field = (page: Page) => page.locator(".bx--tree-node__rename");

/** Where the first letter of the row's name starts, and the row's size. */
const nameBox = (page: Page, id: string) =>
  row(page, id).evaluate((el) => {
    const label = el.querySelector(".bx--tree-node__label");
    if (!label) throw new Error("no label");
    const name = label.querySelector(".bx--tree-node__label__text");
    const input = label.querySelector(".bx--tree-node__rename");
    const rtl = getComputedStyle(el).direction === "rtl";
    const from = label.getBoundingClientRect();
    const start = (box: DOMRect) =>
      rtl ? from.right - box.right : box.left - from.left;
    const box = (name ?? input)?.getBoundingClientRect() ?? new DOMRect();
    return {
      text: Math.round(start(box) + (input ? 8 : 0)),
      height: Math.round(from.height),
      fieldHeight: input && Math.round(box.height),
      end: Math.round(rtl ? box.left - from.left : from.right - box.right),
    };
  });

for (const query of ["", "compact=1", "rtl=1", "mode=virtual"]) {
  test(`the name field keeps the text and the row in place (${query || "default"})`, async ({
    page,
  }) => {
    await page.goto(`/tree-edit.html?${query}`);
    await page.evaluate(() => document.fonts.ready);
    for (const id of ["map", "config"]) {
      await row(page, id).focus();
      const before = await nameBox(page, id);
      await page.keyboard.press("F2");
      await expect(field(page)).toBeFocused();
      const after = await nameBox(page, id);
      expect(after.text, id).toBe(before.text);
      expect(after.height, id).toBe(before.height);
      expect(after.fieldHeight, id).toBe(before.height);
      expect(after.end, id).toBe(8);
      await page.keyboard.press("Escape");
      await expect(row(page, id)).toBeFocused();
    }
  });
}

for (const mode of ["recursive", "virtual"]) {
  test(`a name that is taken has a message below its field (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-edit.html?mode=${mode}`);
    await row(page, "map").focus();
    await page.keyboard.press("F2");
    await field(page).fill("network-policy.yaml");
    const message = page.getByRole("alert");
    await expect(message).toHaveText(
      "network-policy.yaml is already in Configuration",
    );
    const input = await field(page).boundingBox();
    const box = await message.boundingBox();
    if (!input || !box) throw new Error("no box");
    expect(Math.abs(box.y - input.y - input.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.x - input.x)).toBeLessThanOrEqual(1);
    expect(box.width).toBeLessThanOrEqual(input.width + 1);
    // Above the rows it covers.
    await expect(message).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await parity(page).toHold("axe", { include: "body" });
  });

  test(`the row menu starts each edit, and the focus stays in the tree (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-edit.html?mode=${mode}`);
    await row(page, "deploy").focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "New", exact: true }).click();
    await expect(field(page)).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });
    await page.keyboard.type("role");
    await page.keyboard.press("Enter");
    await expect(row(page, "role")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "New at the top level" }).click();
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(row(page, "role")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect(row(page, "role")).toHaveCount(0);
    await expect(row(page, "api")).toBeFocused();

    await page.keyboard.press("Delete");
    await expect(row(page, "api")).toHaveCount(0);
    await expect(row(page, "deploy")).toBeFocused();
  });
}
