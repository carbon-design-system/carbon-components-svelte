import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);
const status = (page: Page, id: string) =>
  row(page, id).locator(".bx--tree-node__status").first();

for (const mode of ["recursive", "virtual"]) {
  test(`F8 goes to the cause that a closed branch shows (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-status.html?mode=${mode}`);
    // Open: the rows inside show their own.
    await expect(
      page.locator(
        "[data-tree-row-id='accounts'] > * > .bx--tree-node__status",
      ),
    ).toHaveCount(0);
    await expect(row(page, "accounts-api")).toContainText(
      "2 failed, 1 minor caution inside",
    );

    await row(page, "accounts-api").focus();
    await page.keyboard.press("F8");
    await expect(row(page, "secrets")).toBeFocused();
    await expect(row(page, "accounts-api")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.keyboard.press("F8");
    await expect(row(page, "pod")).toBeFocused();
    await page.keyboard.press("F8");
    await expect(row(page, "billing")).toBeFocused();
    await page.keyboard.press("Shift+F8");
    await expect(row(page, "pod")).toBeFocused();
  });

  test(`pressing a branch's status goes there too (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-status.html?mode=${mode}`);
    await status(page, "accounts-worker").click();
    await expect(row(page, "job")).toBeFocused();
    await expect(row(page, "accounts-worker")).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });
}

test("the word gives way before the number and the icon", async ({ page }) => {
  await page.goto("/tree-status.html?width=200");
  const { text, number, icon, name } = await status(
    page,
    "accounts-api",
  ).evaluate((node) => {
    const text = node.querySelector(".bx--tree-node__status__text") as Element;
    const range = document.createRange();
    const digits = [...text.childNodes].find((child) =>
      child.textContent?.startsWith("2"),
    ) as Text;
    range.setStart(digits, 0);
    range.setEnd(digits, 1);
    const word = text.querySelector(".bx--tree-node__status__word") as Element;
    const box = text.getBoundingClientRect();
    const label = node.closest(".bx--tree-node__label") as Element;
    return {
      name: label.querySelector(".bx--tree-node__label__text")?.clientWidth,
      text: word.getBoundingClientRect().top >= box.bottom - 1,
      number: range.getBoundingClientRect().bottom <= box.bottom + 1,
      icon: node.querySelector("svg")?.getBoundingClientRect().width,
    };
  });
  expect({ text, number, icon }).toEqual({
    text: true,
    number: true,
    icon: 16,
  });
  expect(name).toBeGreaterThan(40);
});
