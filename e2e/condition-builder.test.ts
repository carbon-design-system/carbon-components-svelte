import AxeBuilder from "statius/axe";
import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const open = async (page: Page, query = "") => {
  await page.goto(`/condition-builder.html?${query}`);
  await expect(
    page.locator(".bx--condition-builder__condition").last(),
  ).toBeVisible();
};
const line = (page: Page, name: string) =>
  page.getByRole("group", { name, exact: true });
const cells = (page: Page, name: string) =>
  line(page, name)
    .locator(":scope > *")
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, end: x + width, height };
      }),
    );

for (const theme of ["white", "g100"]) {
  test(`has no axe violations, ${theme}`, async ({ page }) => {
    for (const query of ["", "types", "readonly"]) {
      await open(page, query);
      await page.evaluate((name) => {
        document.documentElement.setAttribute("theme", name);
        document.documentElement.classList.add(`bx--${name}`);
      }, theme);
      const { violations } = await new AxeBuilder({ page })
        .include("#app")
        .analyze();
      expect.soft(violations, query).toEqual([]);
    }
  });
}

test("takes two lines by its own width, not the window's", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "width=576&locale=en-GB");
  const wide = await cells(page, "Amount at least €3,000");
  expect(new Set(wide.map(({ y }) => y)).size).toBe(1);
  expect(wide.map(({ height }) => height)).toEqual(wide.map(() => 40));

  await open(page, "width=575&locale=en-GB");
  const [field, operator, value, note, remove] = await cells(
    page,
    "Amount at least €3,000",
  );
  expect([operator.y, remove.y]).toEqual([field.y, field.y]);
  expect([value.y, note.y]).toEqual([field.y + 48, field.y + 48]);
  expect(remove.end).toBe(note.end);
});

test("shows every word of the example, and nothing sticks out at 320px", async ({
  page,
}) => {
  await open(page);
  const cut = page
    .locator(".bx--condition-builder .bx--list-box__label")
    .evaluateAll((labels) =>
      labels
        .filter((label) => label.scrollWidth > label.clientWidth)
        .map((label) => label.textContent?.trim()),
    );
  expect(await cut).toEqual([]);

  await page.setViewportSize({ width: 320, height: 900 });
  for (const query of ["", "types"]) {
    await open(page, query);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});

for (const [locale, noteWidth] of [
  ["en-US", "9rem"],
  ["en-US", "12rem"],
  ["es-MX", "4rem"],
  ["en-GB", "9rem"],
]) {
  test(`shows whole times at every width, ${locale}, a note of ${noteWidth}`, async ({
    page,
  }) => {
    await open(page, `types&locale=${locale}&noteWidth=${noteWidth}`);
    const cut = await page.evaluate(() => {
      const builder = document.querySelector(
        ".bx--condition-builder",
      ) as HTMLElement;
      const times = Array.from(
        builder.querySelectorAll(
          "[aria-label^='Time '] .bx--condition-builder__cell--value .bx--list-box__label",
        ),
      );
      const found: string[] = times.length === 2 ? [] : ["no times"];
      for (let width = 688; width >= 288; width -= 8) {
        builder.style.inlineSize = `${width}px`;
        for (const { scrollWidth, clientWidth, textContent } of times) {
          if (scrollWidth > clientWidth) {
            found.push(`${textContent?.trim()} at ${width}`);
          }
        }
      }
      return found;
    });
    expect(cut).toEqual([]);
  });
}

test("reads a date typed as the locale writes it", async ({ page }) => {
  await open(page, "types&locale=en-GB");
  const opened = page.getByRole("group", { name: /^Account opened/ });
  const input = opened.getByRole("textbox");
  await expect(input).toHaveValue("01/12/2026");
  await input.fill("05/12/2026");
  await input.press("Tab");
  await expect(input).toHaveValue("05/12/2026");
  await expect(page.locator("#value")).toContainText('"2026-12-05"');
});

test("mirrors its lines, and keeps an amount in reading order", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() =>
    document.documentElement.setAttribute("dir", "rtl"),
  );
  const boxes = await cells(page, "Amount at least €3,000");
  for (const [index, box] of boxes.slice(1).entries()) {
    expect(box.end).toBeLessThanOrEqual(boxes[index].x + 0.5);
  }
  const amount = line(page, "Amount at least €3,000");
  await expect(amount.locator(".bx--condition-builder__cell").last()).toHaveCSS(
    "border-right-width",
    "1px",
  );
  const [unit, input] = await Promise.all([
    amount.locator(".bx--condition-builder__unit").boundingBox(),
    amount.getByRole("textbox").boundingBox(),
  ]);
  expect(unit?.x).toBeLessThan(input?.x ?? 0);

  // The text of an input has no box of its own, so this is the edge of the
  // input it stands at.
  const digitsEnd = (name: string) =>
    line(page, name)
      .getByRole("textbox")
      .evaluate((node) => {
        const { textAlign, direction, paddingRight } = getComputedStyle(node);
        const side =
          textAlign === "start"
            ? direction === "rtl"
              ? "right"
              : "left"
            : textAlign;
        const { right } = node.getBoundingClientRect();
        return { side, x: right - Number.parseFloat(paddingRight) };
      });
  const days = await digitsEnd("Known for at most 2 days");
  expect(days.side).toBe("right");
  expect(await digitsEnd("Amount at least €3,000")).toEqual(days);
});

test("draws one focus ring around a number and its unit", async ({ page }) => {
  await open(page);
  const known = line(page, "Known for at most 2 days");
  await known.locator(".bx--condition-builder__unit").click();
  await expect(known.getByRole("textbox")).toBeFocused();
  await expect(known.getByRole("textbox")).toHaveCSS("outline-style", "none");
  await expect(known.locator(".bx--condition-builder__number")).toHaveCSS(
    "outline-width",
    "2px",
  );
});

test("opens a list over the lines below it", async ({ page }) => {
  await open(page);
  await line(page, "Amount at least €3,000")
    .getByRole("combobox", { name: "Field" })
    .click();
  const option = page.getByRole("option", { name: "Bank in" });
  const isOnTop = await option.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return node.contains(
      document.elementFromPoint(x + width / 2, y + height / 2),
    );
  });
  expect(isOnTop).toBe(true);
});

for (const dir of ["ltr", "rtl"]) {
  test(`cuts no name in an open list, ${dir}`, async ({ page }) => {
    await open(page, "types&width=600&noteWidth=9rem&locale=en-GB");
    await page.evaluate((value) => {
      document.documentElement.dir = value;
    }, dir);
    const time = page.getByRole("group", { name: /^Time / });
    for (const name of ["Field", "Comparison", "From"]) {
      // biome-ignore lint/performance/noAwaitInLoops: one list at a time
      await time.getByRole("combobox", { name }).click();
      const list = page.getByRole("listbox");
      await expect(list).toBeVisible();
      const found = await list.evaluate((menu) => {
        const field = menu.closest(".bx--list-box") as Element;
        const start = (node: Element) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const { left, right } = range.getBoundingClientRect();
          return Math.round(document.dir === "rtl" ? right : left);
        };
        const options = Array.from(
          menu.querySelectorAll(".bx--list-box__menu-item__option"),
        );
        return {
          cut: options
            .filter((option) => option.scrollWidth > option.clientWidth)
            .map((option) => option.textContent?.trim()),
          inset:
            start(options[0]) -
            start(field.querySelector(".bx--list-box__label") as Element),
        };
      });
      expect(found, name).toEqual({ cut: [], inset: 0 });
      await page.keyboard.press("Escape");
    }
  });
}

test("keeps the rules between fields in high contrast", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const edges = await line(page, "Amount at least €3,000")
    .locator(".bx--condition-builder__cell")
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const field = node.querySelector(
          ".bx--list-box, .bx--condition-builder__number",
        ) as Element;
        const background = getComputedStyle(document.body).backgroundColor;
        const { borderBottomColor, borderBottomWidth } =
          getComputedStyle(field);
        const { borderLeftWidth } = getComputedStyle(node);
        return [
          borderBottomColor !== background && borderBottomWidth,
          borderLeftWidth,
        ];
      }),
    );
  expect(edges).toEqual([
    ["1px", "0px"],
    ["1px", "1px"],
    ["1px", "1px"],
  ]);

  const known = line(page, "Known for at most 2 days");
  const box = known.locator(".bx--condition-builder__number");
  await expect(known.getByRole("textbox")).toHaveCSS("outline-style", "none");
  await expect(box).toHaveCSS("outline-width", "2px");
  await known.getByRole("textbox").focus();
  await expect(box).toHaveCSS("outline-width", "4px");
});
