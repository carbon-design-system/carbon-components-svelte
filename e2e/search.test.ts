import { contrastRatio, pixels } from "plautus";
import { expect, test } from "./helpers/host";
import { kbdColors } from "./helpers/kbd";

test.describe("Search", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/search.html");
  });

  test("renders with label", async ({ page }) => {
    await expect(page.getByTestId("search-query")).toBeVisible();
    await expect(
      page.getByText("Search", { exact: true }).first(),
    ).toBeVisible();
  });

  test("can be located by getByLabel when labelText is set", async ({
    page,
  }) => {
    const search = page.getByTestId("search-query");
    await expect(search).toBeVisible();
    await search.fill("test query");
    await expect(search).toHaveValue("test query");
  });

  test("can be located and interacted with by data-testid", async ({
    page,
  }) => {
    const search = page.getByTestId("search-query");
    await expect(search).toBeVisible();
    await search.fill("carbon");
    await expect(search).toHaveValue("carbon");
  });

  test("clear button clears input", async ({ page }) => {
    const search = page.getByTestId("search-query");
    await search.fill("something");
    await expect(search).toHaveValue("something");
    const firstSearch = page.locator(".bx--search").filter({
      has: page.getByTestId("search-query"),
    });
    await firstSearch
      .getByRole("button", { name: "Clear search input" })
      .click();
    await expect(search).toHaveValue("");
  });

  test("expandable search expands when magnifier is clicked", async ({
    page,
  }) => {
    const wrapper = page.locator(".bx--search--expandable");
    await expect(wrapper).not.toHaveClass(/bx--search--expanded/);
    await wrapper.locator(".bx--search-magnifier").click();
    await expect(wrapper).toHaveClass(/bx--search--expanded/);
  });

  test("expandable search expands on input focus", async ({ page }) => {
    const wrapper = page.locator(".bx--search--expandable");
    await wrapper.locator(".bx--search-magnifier").click();
    const input = wrapper.getByRole("searchbox");
    await input.focus();
    await expect(wrapper).toHaveClass(/bx--search--expanded/);
  });

  test("expandable search collapses on Escape then blur when empty", async ({
    page,
  }) => {
    const wrapper = page.locator(".bx--search--expandable");
    await wrapper.locator(".bx--search-magnifier").click();
    const searchbox = wrapper.getByRole("searchbox");
    await searchbox.focus();
    await page.keyboard.press("Escape");
    // Blur by focusing the other search field so behavior does not depend on
    // Tab order (differs across browsers with in-component controls).
    await page.getByTestId("search-query").click();
    await expect(wrapper).not.toHaveClass(/bx--search--expanded/);
  });

  test("focuses a field in view without scrolling the page", async ({
    page,
  }) => {
    await page.addStyleTag({ content: "html { scroll-padding-top: 4rem }" });
    await page.evaluate(() => window.scrollTo(0, 400));
    const before = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("/");

    await expect(
      page.getByTestId("sticky-shortcut").getByRole("searchbox"),
    ).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test("shows its shortcut on a background, readable and clear of the text", async ({
    page,
  }) => {
    const search = page.getByTestId("sticky-shortcut");
    for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
      await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
      }, theme);
      const { fill, surface, text } = await kbdColors(search, "input");
      expect.soft(surface, `${theme} background`).not.toBe(fill);
      expect
        .soft(contrastRatio(text, surface), `${theme} contrast`)
        .toBeGreaterThanOrEqual(4.5);
    }
    const gap = await search.evaluate((search) => {
      const input = search.querySelector("input") as HTMLInputElement;
      const keys = search.querySelector(".bx--kbd") as HTMLElement;
      const end =
        input.getBoundingClientRect().right -
        Number.parseFloat(getComputedStyle(input).paddingInlineEnd);
      return keys.getBoundingClientRect().left - end;
    });
    expect(gap).toBeGreaterThanOrEqual(8);
  });

  test("draws each variant at the default's height", async ({ page }) => {
    const read = (variant: string) =>
      page
        .locator(
          `[data-variant="${variant}"] input[type="search"], [data-variant="${variant}"] input`,
        )
        .first()
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            height: el.getBoundingClientRect().height,
            border: style.borderBottomColor,
            background: style.backgroundColor,
          };
        });
    const clear = "rgba(0, 0, 0, 0)";
    const base = await read("default");
    const fill = await read("fill");
    const ghost = await read("ghost");

    expect(base.border).not.toBe(clear);
    expect(fill).toEqual({ ...base, border: clear });
    expect(ghost).toEqual({ ...base, border: clear, background: clear });

    // A ghost field fills on hover and while it holds a value.
    const filled = await read("ghost-value");
    expect(filled.background).not.toBe(clear);
    await page.locator('[data-variant="ghost"] input').hover();
    // The fill fades in.
    await expect
      .poll(async () => (await read("ghost")).background)
      .toBe(filled.background);
  });

  test("defaults to the 40px md height, as in v11", async ({ page }) => {
    await expect(page.getByTestId("search-query")).toHaveCSS("height", "40px");
  });
});

// With focus in the field, a hovered clear button drew its own focus ring
// inside the field's. On Search its start-edge strip hid the inner edge;
// ToolbarSearch hides that strip, so the edge showed.
test("a hovered clear button adds no ring to the focused field", async ({
  page,
}) => {
  const cases = [
    {
      component: "Search",
      open: () => page.goto("/search.html"),
      scope: ".bx--search:has([data-testid=search-query])",
    },
    {
      component: "ToolbarSearch",
      open: () => page.goto("/data-table-variants.html"),
      scope: "[data-testid=toolbar] .bx--toolbar-search-container-persistent",
    },
  ];
  for (const { component, open, scope } of cases) {
    await open();
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await page.locator(`${scope} input`).fill("us-east");
    await page.hover(`${scope} .bx--search-close`);
    for (const theme of ["white", "g100"]) {
      const name = `${component} ${theme}`;
      const read = await page.evaluate(
        ([scope, theme]) => {
          document.documentElement.setAttribute("theme", theme);
          const root = document.querySelector(scope);
          const close = root?.querySelector(".bx--search-close");
          if (!root || !close) throw new Error(`no ${scope}`);
          const rings = [root, ...root.querySelectorAll("*")].filter((el) => {
            const style = getComputedStyle(el);
            return (
              style.outlineStyle !== "none" &&
              Number.parseFloat(style.outlineWidth) > 0 &&
              !/rgba\(.*, 0\)$/.test(style.outlineColor)
            );
          });
          const { x, y, width, height } = close.getBoundingClientRect();
          const probe = document.createElement("span");
          probe.style.color = "var(--cds-focus)";
          document.body.append(probe);
          const focus = getComputedStyle(probe).color;
          probe.remove();
          return {
            rings: rings.map((el) => el.className || el.tagName),
            // Inside the field's 2px ring: the button minus its top, bottom
            // and inline-end edges.
            clip: { x, y: y + 2, width: width - 2, height: height - 4 },
            focus,
          };
        },
        [scope, theme] as const,
      );
      expect.soft(read.rings, `${name} rings`).toEqual(["bx--search-input"]);
      const png = await page.screenshot({ clip: read.clip });
      const { count: focusPixels } = (await pixels(png)).count(read.focus, {
        tolerance: 2,
      });
      expect.soft(focusPixels, `${name} focus pixels inside`).toBe(0);
    }
  }
});

test("a small toolbar's search keeps 8px between its icon and text", async ({
  page,
}) => {
  await page.goto("/toolbar-sizes.html");
  const gaps = await page
    .getByTestId("toolbar-sm")
    .locator(".bx--search")
    .evaluateAll((searches) =>
      searches.map((search) => {
        const icon = search.querySelector("svg.bx--search-magnifier-icon");
        const input = search.querySelector("input");
        if (!icon || !input) throw new Error("no icon or input");
        const iconEnd =
          icon.getBoundingClientRect().right -
          Number.parseFloat(getComputedStyle(icon).paddingRight);
        const textStart =
          input.getBoundingClientRect().left +
          Number.parseFloat(getComputedStyle(input).paddingLeft);
        return textStart - iconEnd;
      }),
    );
  // The persistent search, then the expandable one.
  expect(gaps).toEqual([8, 8]);
});

test("in a Stack, the text of a search is under its field and the gap after it", async ({
  page,
}) => {
  await page.goto("/search.html?stack");
  await expect(page.getByTestId("stack")).toBeVisible();
  const { gaps, inside } = await page.evaluate(() => {
    const boxes = (selector: string) =>
      Array.from(document.querySelectorAll(selector), (el) =>
        el.getBoundingClientRect(),
      );
    const fields = boxes(".bx--stack .bx--search");
    const texts = boxes(
      ".bx--stack :is(.bx--search ~ .bx--form__helper-text, .bx--search ~ .bx--form-requirement, .bx--token-search__line)",
    );
    return {
      inside: texts.map((text, i) => text.top - fields[i].bottom),
      gaps: texts.map((text, i) => fields[i + 1].top - text.bottom),
    };
  });
  expect(inside).toHaveLength(3);
  for (const space of inside) expect(space).toBeLessThanOrEqual(8);
  for (const gap of gaps) expect(Math.round(gap)).toBe(32);
});
