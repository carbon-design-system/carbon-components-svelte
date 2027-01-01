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

test("each inline field has its message 4px below, and no space without one", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const spaces = await page.evaluate(() => {
    const fields = document.querySelectorAll(
      ".row :is(.bx--list-box__wrapper, .bx--date-range-picker)",
    );
    return Array.from(fields, (field) => {
      const box = field
        .querySelector(".bx--list-box, .bx--date-range-picker__button")
        ?.getBoundingClientRect();
      const message = field
        .querySelector(".bx--form-requirement, .bx--form__helper-text")
        ?.getBoundingClientRect();
      const end = message?.top ?? field.getBoundingClientRect().bottom;
      return `${message ? "message" : "none"} ${end - (box?.bottom ?? 0)}`;
    });
  });
  expect(spaces.length).toBeGreaterThan(50);
  expect([...new Set(spaces)].sort()).toEqual(["message 4", "none 0"]);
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

const dates = (page: Page, name: string) =>
  page.getByTestId(name).locator(".bx--date-range-picker__button");

test("an inline DateRangePicker looks like an inline Dropdown", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  for (const state of ["plain", "small", "compact", "disabled", "invalid"]) {
    const [dropdown] = await looks(row(page, `${state}-single`));
    const fields = await dates(page, `${state}-dates`).evaluateAll((buttons) =>
      buttons.map((button) => {
        const { x, right, height } = button.getBoundingClientRect();
        const root = button.closest(".bx--date-range-picker");
        const label = root?.querySelector(".bx--label");
        const [icon, arrow] = [
          button.querySelector(".bx--date-range-picker__icon"),
          button.querySelector(".bx--date-range-picker__chevron"),
        ].map((svg) => svg?.getBoundingClientRect());
        const style = getComputedStyle(button);
        return {
          height,
          gap: x - (label?.getBoundingClientRect().right ?? 0),
          background: style.backgroundColor,
          line: style.borderBottomWidth,
          iconStart: (icon?.x ?? 0) - x,
          arrowEnd: right - (arrow?.right ?? 0),
        };
      }),
    );
    expect(fields).toHaveLength(3);
    for (const field of fields) {
      expect.soft(field, state).toEqual({
        height: dropdown.height,
        gap: dropdown.gap,
        background: dropdown.background,
        line: dropdown.line,
        iconStart: 8,
        arrowEnd: 8,
      });
    }
  }
});

test("an inline DateRangePicker is as wide as its days, also in a toolbar", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  for (const button of [
    dates(page, "plain-dates").nth(1),
    dates(page, "toolbar-default"),
  ]) {
    const gaps = await button.evaluate((node) => {
      const [name, days, arrow] = [
        node.querySelector(".bx--date-range-picker__name"),
        node.querySelector(".bx--date-range-picker__days"),
        node.querySelector(".bx--date-range-picker__chevron"),
      ].map((part) => part?.getBoundingClientRect());
      if (!(name && days && arrow)) return null;
      return { wraps: days.top >= name.bottom, arrow: arrow.x - days.right };
    });
    expect(gaps).toEqual({ wraps: false, arrow: 8 });
  }
});

test("a narrow inline DateRangePicker shows its days in full or not at all", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const shown = await dates(page, "plain-dates")
    .nth(1)
    .evaluate((button) => {
      const root = button.closest<HTMLElement>(".bx--date-range-picker");
      const line = button.querySelector(".bx--date-range-picker__value");
      const days = button.querySelector(".bx--date-range-picker__days");
      if (!(root && line && days)) return [];
      return [200, 260, 400].map((width) => {
        root.style.maxInlineSize = `${width}px`;
        const fits = button.getBoundingClientRect().right;
        const edge = root.getBoundingClientRect().left + width;
        if (fits > edge) return "runs out";
        const { top } = days.getBoundingClientRect();
        if (top >= line.getBoundingClientRect().bottom) return "hidden";
        return days.scrollWidth > days.clientWidth ? "cut" : "full";
      });
    });
  expect(shown).toEqual(["hidden", "hidden", "full"]);
});

test("on a phone an inline DateRangePicker in a toolbar shows its name only", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const button = dates(page, "toolbar-default");
  const room = () =>
    button.evaluate((node) => {
      const [name, arrow] = [
        node.querySelector(".bx--date-range-picker__name"),
        node.querySelector(".bx--date-range-picker__chevron"),
      ].map((part) => part?.getBoundingClientRect());
      return name && arrow ? arrow.x - name.right : null;
    });
  expect(await room()).toBeGreaterThan(8);
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await room()).toBe(8);
  // A screen reader still gets the days.
  await expect(button).toHaveAccessibleName(/First week Dec 1/);
});

for (const dir of ["ltr", "rtl"])
  test(`a label in a toolbar stands apart from the field before it in ${dir}`, async ({
    page,
  }) => {
    await page.goto("/inline-fields.html");
    await page.evaluate((direction) => {
      document.documentElement.dir = direction;
    }, dir);
    const spaces = await page.getByTestId("labels").evaluate((toolbar) => {
      const fields = [
        ...toolbar.querySelectorAll(
          ".bx--list-box, .bx--select-input, .bx--date-range-picker__button",
        ),
      ].map((field) => {
        const label = field
          .closest(
            ".bx--list-box__wrapper, .bx--select, .bx--date-range-picker",
          )
          ?.querySelector(".bx--label:not(.bx--visually-hidden)");
        return [label ?? field, field].map((node) =>
          node.getBoundingClientRect(),
        );
      });
      return fields.slice(1).map(([start], index) => {
        const before = fields[index][1];
        return Math.round(
          Math.max(start.left - before.right, before.left - start.right),
        );
      });
    });
    expect(spaces).toEqual([24, 24, 24, 24, 0]);
  });

test("the space between inline fields closes before a toolbar spills", async ({
  page,
}) => {
  await page.goto("/inline-fields.html");
  const spill = await page.getByTestId("labels-full").evaluate((toolbar) => {
    const { left, right } = toolbar.getBoundingClientRect();
    return [...toolbar.querySelectorAll(".bx--toolbar-content > *")].map(
      (node) => {
        const box = node.getBoundingClientRect();
        return Math.round(Math.max(0, left - box.left, box.right - right));
      },
    );
  });
  expect(spill).toEqual([0, 0, 0, 0, 0]);
});
