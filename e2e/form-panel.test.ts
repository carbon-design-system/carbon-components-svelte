import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/** For each label: where its text and its control are. */
const measure = (page: Page, labels: string[]) =>
  page.evaluate((names) => {
    const lineOf = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects()[0];
    };
    return names.map((name) => {
      const label = [
        ...document.querySelectorAll<HTMLLabelElement>("label"),
      ].find((item) => item.textContent?.trim().startsWith(name))!;
      const control = document.getElementById(label.htmlFor)!;
      const field = (
        control.closest(".bx--list-box, .bx--number__input-wrapper") ?? control
      ).getBoundingClientRect();
      const text = lineOf(label);
      return {
        name,
        isBeside: field.left >= text.right && field.top < text.bottom,
        start: Math.round(field.left),
        end: Math.round(field.right),
        // From the middle of the label's first line to the field's.
        offset: Math.abs(
          (text.top + text.bottom - field.top - field.bottom) / 2,
        ),
      };
    });
  }, labels);

const BESIDE = [
  "Shows",
  "Since",
  "From",
  "Second approval",
  "Text",
  "Password",
  "Number",
  "Select",
  "Combo box",
  "Multiselect",
  "Date",
  "Time",
];

test.describe("Form panel", () => {
  for (const size of ["xs", "sm", "md", "xl"]) {
    test(`puts each label beside its field, on its line, at ${size}`, async ({
      page,
    }) => {
      await page.goto(`/form-panel.html?all&size=${size}`);
      const fields = await measure(page, BESIDE);
      const { start, end } = fields[0];
      for (const field of fields) {
        const { name, offset } = field;
        expect(field).toEqual({ name, isBeside: true, start, end, offset });
        expect({ name, isLevel: offset <= 2 }).toEqual({ name, isLevel: true });
      }
    });
  }

  test("gives a field with two dates the whole line", async ({ page }) => {
    await page.goto("/form-panel.html?all");
    const [dates] = await measure(page, ["Two dates"]);
    expect(dates).toEqual({ ...dates, isBeside: false, start: 16, end: 304 });
  });

  test("puts the message under the field", async ({ page }) => {
    await page.goto("/form-panel.html?all&invalid");
    const field = await page.getByLabel("To", { exact: true }).boundingBox();
    const error = await page.getByText("Enter more than 0.").boundingBox();
    if (!field || !error) throw new Error("no box");
    expect(Math.abs(error.x - field.x)).toBeLessThanOrEqual(1);
    expect(error.y).toBeGreaterThanOrEqual(field.y + field.height);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has the label above where the panel is under 280px", async ({
    page,
  }) => {
    await page.goto("/form-panel.html?width=279");
    const fields = await measure(page, ["Shows", "Since", "From"]);
    expect(fields.map(({ isBeside }) => isBeside)).toEqual([
      false,
      false,
      false,
    ]);
    await page.goto("/form-panel.html?width=280");
    const [shows] = await measure(page, ["Shows"]);
    expect(shows.isBeside).toBe(true);
  });

  test("keeps an open list over the next section @webkit", async ({ page }) => {
    await page.goto("/form-panel.html");
    await page.getByRole("combobox", { name: "Compare with" }).click();
    const isOnTop = await page
      .getByRole("option", { name: "Nothing" })
      .evaluate((option) => {
        const { left, bottom } = option.getBoundingClientRect();
        const next = document.querySelectorAll(".bx--form-section")[1];
        const isOver = next.getBoundingClientRect().top < bottom;
        return (
          isOver &&
          option.contains(document.elementFromPoint(left + 20, bottom - 4))
        );
      });
    expect(isOnTop).toBe(true);
  });
});
