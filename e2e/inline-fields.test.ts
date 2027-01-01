import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";

const STATES = [
  "plain",
  "small",
  "compact",
  "disabled",
  "readonly",
  "invalid",
  "warning",
];

/** What the eye compares: the field, its label, its text and its icons. */
const looks = (fields: Locator) =>
  fields.evaluateAll((boxes) =>
    boxes.map((box) => {
      const { x, y, right, width, height } = box.getBoundingClientRect();
      const at = (selector: string, root: ParentNode | null = box) =>
        root?.querySelector(selector)?.getBoundingClientRect();
      const text = at(".bx--list-box__label, .bx--multi-select__names");
      const style = getComputedStyle(box);
      return {
        width,
        height,
        gap: x - (at(".bx--label", box.parentElement)?.right ?? 0),
        background: style.backgroundColor,
        line: style.borderBottomWidth,
        textStart: (text?.x ?? 0) - x,
        textTop: (text?.y ?? 0) - y,
        arrowEnd: right - (at(".bx--list-box__menu-icon")?.right ?? 0),
        iconEnd: right - (at(".bx--list-box__invalid-icon")?.right ?? right),
      };
    }),
  );

const row = (page: Page, name: string) =>
  page.getByTestId(name).locator(".bx--list-box");

test("an inline TreeSelect looks like the inline field of its kind", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  for (const state of STATES) {
    const [dropdown, tree, search] = await looks(row(page, `${state}-single`));
    expect.soft(tree, state).toEqual(dropdown);
    for (const key of ["height", "gap", "background", "line"] as const) {
      expect.soft(search[key], `${state} ${key}`).toBe(dropdown[key]);
    }
    const [multiSelect, checkboxes] = await looks(
      row(page, `${state}-checkbox`),
    );
    expect.soft(checkboxes, state).toEqual(multiSelect);
  }
});

test("the menu of an inline TreeSelect has room and keeps its levels", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const field = row(page, "plain-single").nth(1);
  await field.getByRole("combobox").click();
  const edges = (target: Locator) =>
    target.evaluate((node) => {
      const { left, right } = node.getBoundingClientRect();
      return { left, right };
    });
  const menu = await edges(page.getByRole("tree"));
  expect(menu.left).toBe((await edges(field)).left);
  expect(menu.right - menu.left).toBe(288);

  const starts = await page
    .locator(".bx--tree-select .bx--list-box__menu-item__option")
    .evaluateAll((options) =>
      options.map((option) => option.getBoundingClientRect().left),
    );
  expect(starts.map((left) => left - menu.left)).toEqual([8, 24, 24, 8]);
});

test("an inline TreeSelect with columns is as wide as its path", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const field = row(page, "columns");
  await expect(field.locator(".bx--multi-select__names-text")).toHaveText(
    "North / Hamburg",
  );
  await field.getByRole("combobox").click();
  const columns = page.locator(".bx--tree-select__column");
  await expect(columns).toHaveCount(2);
  expect(
    await columns.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().width),
    ),
  ).toEqual([240, 240]);
});

test("a search in a toolbar leaves an inline TreeSelect its width", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const width = (field: Locator) =>
    field.evaluate((box) => box.getBoundingClientRect().width);
  const alone = await width(row(page, "plain-single").nth(1));
  const field = page.getByTestId("toolbar-default").locator(".bx--tree-select");
  expect(await width(field)).toBe(alone);
});
