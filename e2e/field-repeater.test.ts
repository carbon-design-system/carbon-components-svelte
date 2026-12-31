import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

type Box = { x: number; y: number; width: number; height: number };

/** The box of each match, from the top of the page. */
const boxes = (page: Page, selector: string): Promise<Box[]> =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
      }),
    selector,
  );

const REMOVE = ".bx--field-repeater__remove";
const NAME = "input.bx--text-input:not([type=email])";
const levels = (list: Box[]) => list.map(({ y }) => Math.round(y));

test.describe("FieldRepeater", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/field-repeater.html?error&min=3");
    });
    testAxeInThemes();
  });

  test("puts each button level with the fields of its row", async ({
    page,
  }) => {
    await page.goto("/field-repeater.html?show=controls");
    const buttons = levels(await boxes(page, REMOVE));
    expect(buttons).toHaveLength(3);
    for (const field of [
      ".bx--select-input",
      ".bx--number__input-wrapper",
      ".bx--date-picker__input",
    ]) {
      expect.soft(levels(await boxes(page, field)), field).toEqual(buttons);
    }
    const [first, second, third] = buttons;
    expect([second - first, third - second]).toEqual([48, 48]);
  });

  test("an error moves the next row down, not the button", async ({ page }) => {
    await page.goto("/field-repeater.html?error");
    const buttons = levels(await boxes(page, REMOVE));
    expect(levels(await boxes(page, ".bx--select-input"))).toEqual(buttons);
    const [message] = await boxes(page, ".bx--form-requirement");
    expect(message.y + message.height).toBeLessThanOrEqual(buttons[2]);
  });

  test("shows the labels in the first row, and in every row when stacked", async ({
    page,
  }) => {
    const shown = async () =>
      (await boxes(page, ".bx--field-repeater__entry label")).filter(
        ({ width }) => width > 1,
      ).length;
    await page.goto("/field-repeater.html?width=416");
    expect(await shown()).toBe(3);
    const row = await boxes(page, `${NAME}, .bx--select-input`);
    expect(new Set(levels(row.slice(0, 3))).size).toBe(1);

    await page.goto("/field-repeater.html?width=415");
    expect(await shown()).toBe(9);
    const buttons = levels(await boxes(page, REMOVE));
    const fields = levels(await boxes(page, NAME));
    expect([fields[0], fields[2], fields[4]]).toEqual(buttons);
  });

  test("leaves a FormRow in an entry alone", async ({ page }) => {
    const row = ".bx--field-repeater__fields .bx--form-row__fields";
    const measure = async (width: number) => {
      await page.goto(
        `/field-repeater.html?show=form-rows&count=2&width=${width}`,
      );
      const fields = await boxes(page, `${row} > *`);
      const labels = await boxes(page, `${row} label`);
      expect(fields).toHaveLength(8);
      expect(new Set(fields.map((field) => Math.round(field.width))).size).toBe(
        1,
      );
      expect(labels.filter((label) => label.width > 1)).toHaveLength(8);
      return fields[0].width;
    };
    expect(await measure(672)).toBe(320);
    expect(await measure(390)).toBe(390);
  });

  test("puts the buttons on the left in RTL", async ({ page }) => {
    await page.goto("/field-repeater.html");
    await setDirection(page, "rtl");
    const [button] = await boxes(page, REMOVE);
    const [field] = await boxes(page, ".bx--select-input");
    expect(button.x + button.width).toBeLessThan(field.x);
  });
});
