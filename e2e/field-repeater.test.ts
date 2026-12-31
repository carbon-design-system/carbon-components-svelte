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

  test.describe("collapsible", () => {
    const header = (page: Page, name: string) =>
      page.getByRole("button", { name: new RegExp(`^${name}`) });

    test.describe("axe", () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(
          "/field-repeater.html?show=form-rows&collapsible&error",
        );
      });
      testAxeInThemes();
    });

    test("a closed entry is one line, and Tab skips its fields", async ({
      page,
    }) => {
      await page.goto("/field-repeater.html?show=form-rows&collapsible");
      const entries = await boxes(page, ".bx--field-repeater__entry");
      expect(entries.map(({ height }) => height)).toEqual([41, 41, 41]);

      await header(page, "Lena").focus();
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("button", { name: "Remove Lena Vogt" }),
      ).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(header(page, "Tomasz")).toBeFocused();
    });

    test("the whole line opens it, and its fields stand under the name", async ({
      page,
    }) => {
      const open = async (width: number) => {
        await page.goto(
          `/field-repeater.html?show=form-rows&collapsible&width=${width}`,
        );
        const line = await header(page, "Lena").boundingBox();
        const remove = await page
          .getByRole("button", { name: "Remove Lena Vogt" })
          .boundingBox();
        if (!line || !remove) throw new Error("no box");
        expect(line.x + line.width).toBe(remove.x);
        await page.mouse.click(line.x + line.width - 4, line.y + 4);
        const [field] = await boxes(page, "input.bx--text-input");
        return Math.round(field.x - line.x);
      };
      expect(await open(600)).toBe(28);
      expect(await open(416)).toBe(28);
      expect(await open(415)).toBe(0);
    });

    test("a narrow entry has its detail under the name, on one line", async ({
      page,
    }) => {
      const DETAIL = ".bx--field-repeater__detail";
      await page.goto(
        "/field-repeater.html?show=form-rows&collapsible&width=416",
      );
      const [name] = await boxes(page, ".bx--field-repeater__title");
      const [beside] = await boxes(page, DETAIL);
      expect(beside.x).toBe(name.x + name.width + 12);

      await page.goto(
        "/field-repeater.html?show=form-rows&collapsible&width=200",
      );
      const [narrow] = await boxes(page, ".bx--field-repeater__title");
      const [below] = await boxes(page, DETAIL);
      expect(below.x).toBe(narrow.x);
      expect(below.y).toBeGreaterThanOrEqual(narrow.y + narrow.height);
      expect(below.height).toBeLessThan(24);
    });

    test("only an open menu comes near a `SaveBar`, not the entries", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 704, height: 400 });
      await page.goto("/field-repeater.html?show=form-rows&collapsible&bar");
      await header(page, "Lena").click();
      await header(page, "Tomasz").click();
      await page.locator("button.bx--list-box__field").first().click();
      await expect(page.locator(".bx--list-box__menu")).toBeVisible();
      const onSave = await page.evaluate(() => {
        const middle = (element: Element | undefined) => {
          if (!element) throw new Error("no element");
          const { x, y, width, height } = element.getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        };
        const save = [...document.querySelectorAll("button")].find(
          ({ textContent }) => textContent?.trim() === "Save",
        );
        const phones = document.querySelectorAll("input.bx--text-input");
        window.scrollBy(0, middle(phones[5]).y - middle(save).y);
        const { x, y } = middle(save);
        return {
          field: Math.round(middle(phones[5]).y - y),
          top: document.elementFromPoint(x, y)?.textContent?.trim(),
        };
      });
      expect(onSave).toEqual({ field: 0, top: "Save" });
    });

    test("opens in a disabled repeater", async ({ page }) => {
      await page.goto(
        "/field-repeater.html?show=form-rows&collapsible&disabled",
      );
      await header(page, "Lena").click();
      const field = page.locator("input.bx--text-input").first();
      await expect(field).toBeVisible();
      await expect(field).toBeDisabled();
    });

    test("opens for its first error, and for a link to a field in it", async ({
      page,
    }) => {
      await page.goto(
        "/field-repeater.html?show=form-rows&collapsible&error&late&summary",
      );
      const tomasz = header(page, "Tomasz");
      await expect(tomasz).toHaveAttribute("aria-expanded", "false");
      await page.getByRole("button", { name: "Check" }).click();
      await expect(tomasz).toHaveAttribute("aria-expanded", "true");
      await expect(tomasz).toHaveText(/1 error/);

      await tomasz.click();
      await expect(tomasz).toHaveAttribute("aria-expanded", "false");
      await page.getByRole("link", { name: "Enter the full address." }).click();
      await expect(page.locator("#mail-1")).toBeFocused();
      await expect(tomasz).toHaveAttribute("aria-expanded", "true");
    });
  });

  test("puts the buttons on the left in RTL", async ({ page }) => {
    await page.goto("/field-repeater.html");
    await setDirection(page, "rtl");
    const [button] = await boxes(page, REMOVE);
    const [field] = await boxes(page, ".bx--select-input");
    expect(button.x + button.width).toBeLessThan(field.x);
  });
});
