import type { Locator, Page } from "statius/test";
import { expect, test } from "./host";
import { parity } from "./parity";

// TimezonePicker, CountryPicker and LanguagePicker read the browser's `Intl`
// data, so their tests ask the browser for the list too and check that every
// entry can be found by typing its name.

export type Entry = { query: string; id: string };

/**
 * Types each query into an open picker, in the page and without waiting for
 * a frame, and returns the entries whose option never showed up.
 */
export function missing(field: Locator, entries: Entry[]) {
  return field.evaluate(async (input, entries) => {
    const set = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    const lost: string[] = [];
    for (const { query, id } of entries) {
      set?.call(input, query);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      // One query at a time, so each is answered before the next.
      await new Promise((resolve) => setTimeout(resolve));
      const found = document.querySelector(`[role=option][id$="-${id}"]`);
      if (!found) lost.push(`${id} (${query})`);
    }
    return lost;
  }, entries);
}

export async function open(page: Page, name: string) {
  const field = page.getByRole("combobox", { name, exact: true });
  await field.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  return field;
}

export const optionTexts = (page: Page, selector = ".bx--intl-picker__text") =>
  page.getByRole("option").locator(selector).allTextContents();

const ANY_TEXT = /./;

type PickerPage = {
  /** The component, as the test names say it. */
  component: string;
  /** The field's label on the page, and in its Modal. */
  name: string;
  modalName: string;
  /** Opens the page: bivium reads only a literal URL in the test file. */
  open: (page: Page, query: string) => Promise<unknown>;
};

/** Registers the axe scans a picker's page takes, in and out of a Modal. */
export function pickerA11y({ component, name, modalName, open }: PickerPage) {
  test.describe(`${component} a11y`, () => {
    for (const [title, query] of [
      // A light and a dark theme; the dark one also right to left, in a
      // script other than Latin.
      ["White", ""],
      ["Gray 100, RTL, Arabic", "theme=g100&dir=rtl&locale=ar"],
    ]) {
      test(`${title} has no detectable violations, closed or open`, async ({
        page,
      }) => {
        await open(page, query);
        const combobox = page.getByRole("combobox", { name, exact: true });
        await expect(combobox).toBeVisible();
        await parity(page).toHold("axe", { include: "#app" });

        await combobox.click();
        await expect(page.getByRole("listbox")).toBeVisible();
        await expect(page.getByRole("option").first()).toBeVisible();
        await parity(page).toHold("axe", { include: "#app" });

        // A query that matches a few rows, and one that matches none.
        await combobox.fill("a");
        await expect(page.getByRole("option").first()).toBeVisible();
        await parity(page).toHold("axe", { include: "#app" });
        await combobox.fill("zzzz");
        await expect(page.getByRole("listbox")).toContainText(ANY_TEXT);
        await parity(page).toHold("axe", { include: "#app" });
      });
    }

    test("in a Modal has no detectable violations", async ({ page }) => {
      await open(page, "");
      await page.getByTestId("open-modal").click();
      await page
        .getByRole("combobox", { name: modalName, exact: true })
        .click();
      await expect(page.getByRole("listbox")).toBeVisible();

      // The menu is in a portal outside any landmark, as every portalled
      // menu is.
      await parity(page).toHold("axe", { disableRules: ["region"] });
    });
  });
}
