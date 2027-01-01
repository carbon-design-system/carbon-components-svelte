import { pixels } from "plautus";
import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

// Forced colors (Windows contrast themes) repaint author colors with a few
// system colors and drop box-shadows, so a state drawn only as a tint, an
// inset bar or a shadow ring vanishes. Chromium reports the forced values from
// getComputedStyle, so these read what a user in that mode sees.

const SYSTEM_COLORS = [
  "Canvas",
  "CanvasText",
  "Highlight",
  "HighlightText",
  "GrayText",
  "LinkText",
  "ButtonText",
  "ButtonBorder",
] as const;
type SystemColor = (typeof SYSTEM_COLORS)[number];

// System colors resolve per platform, so look them up instead of hardcoding.
function systemColors(page: Page) {
  return page.evaluate((names) => {
    const probe = document.createElement("div");
    document.body.append(probe);
    const colors = Object.fromEntries(
      names.map((name) => {
        probe.style.backgroundColor = name;
        return [name, getComputedStyle(probe).backgroundColor];
      }),
    );
    probe.remove();
    return colors;
  }, SYSTEM_COLORS) as Promise<Record<SystemColor, string>>;
}

function style(page: Page, selector: string, pseudo?: string) {
  return page.evaluate(
    ([selector, pseudo]) => {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`no ${selector}`);
      const s = getComputedStyle(el, pseudo);
      return {
        background: s.backgroundColor,
        backgroundImage: s.backgroundImage,
        borderColor: s.borderLeftColor,
        color: s.color,
        outline: `${s.outlineStyle} ${s.outlineWidth}`,
        outlineColor: s.outlineColor,
        fill: s.fill,
      };
    },
    [selector, pseudo ?? null] as const,
  );
}

type Side = "top" | "right" | "bottom" | "left";

// A border triangle has a painted edge and two transparent edges of nonzero
// width. Forced colors must not paint over the transparent edges.
function triangleEdges(page: Page, selector: string, pseudo?: string) {
  return page.evaluate(
    ([selector, pseudo]) => {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`no ${selector}`);
      const computed = getComputedStyle(el, pseudo);
      return Object.fromEntries(
        ["top", "right", "bottom", "left"]
          .filter(
            (side) =>
              Number.parseFloat(
                computed.getPropertyValue(`border-${side}-width`),
              ) > 0,
          )
          .map((side) => [
            side,
            computed.getPropertyValue(`border-${side}-color`),
          ]),
      );
    },
    [selector, pseudo ?? null] as const,
  );
}

function triangleColors(side: Side, color: string) {
  const perpendicular =
    side === "top" || side === "bottom" ? ["right", "left"] : ["top", "bottom"];
  return {
    [side]: color,
    [perpendicular[0]]: "rgba(0, 0, 0, 0)",
    [perpendicular[1]]: "rgba(0, 0, 0, 0)",
  };
}

// Share of the most common color in a screenshot of an element's first line
// of text: 1 when the text doesn't show. Forced text sits on a `Canvas`
// backplate, which getComputedStyle doesn't report.
async function flatness(page: Page, selector: string) {
  const clip = await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error(`no ${selector}`);
    // The clip is in viewport coordinates.
    el.scrollIntoView({ block: "center" });
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) =>
        node.textContent?.trim()
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP,
    });
    const text = walker.nextNode();
    if (!text) throw new Error(`no text in ${selector}`);
    const range = document.createRange();
    range.selectNodeContents(text);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  }, selector);
  const image = await pixels(await page.screenshot({ clip }));
  return image.count([]).commonest?.share ?? 0;
}

// Share of the pixels in the band `width` px inside an element's edge that
// show its ring: 1 when nothing covers the ring. A pixel in `Canvas` or
// `CanvasText` is a fill or a line drawn over it. The ring's own color
// differs where it blends with an edge below, since the emulated
// `Highlight` is translucent.
async function ringShare(
  page: Page,
  selector: string,
  system: Record<SystemColor, string>,
  width = 4,
) {
  const clip = await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error(`no ${selector}`);
    // The clip is in viewport coordinates.
    el.scrollIntoView({ block: "center" });
    const { x, y, width, height } = el.getBoundingClientRect();
    return {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    };
  }, selector);
  const image = await pixels(await page.screenshot({ clip }));
  const covered = image.count([system.Canvas, system.CanvasText], {
    tolerance: 2,
    band: width,
  });
  return 1 - covered.share;
}

// Colors (`rgb(r, g, b)`) of the pixels in page rows `ys`, from `x` to
// `x + width`.
async function pixelRows(page: Page, x: number, width: number, ys: number[]) {
  const top = Math.round(Math.min(...ys));
  const clip = {
    x: Math.round(x),
    y: top,
    width: Math.round(width),
    height: Math.round(Math.max(...ys)) - top + 1,
  };
  const image = await pixels(await page.screenshot({ clip }));
  return ys.map((row) =>
    Array.from({ length: image.width }, (_, x) =>
      image.at(x, Math.round(row) - top),
    ),
  );
}

test.describe("forced colors", () => {
  let system: Record<SystemColor, string>;

  test.beforeEach(async ({ page, browserName }) => {
    // WebKit matches the media query but paints author colors unchanged, so
    // a transparent outline stays transparent. Safari has no such mode.
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/forced-colors.html");
    await expect(page.locator(".bx--tree-node").first()).toBeVisible();
    system = await systemColors(page);
  });

  test("year steppers keep distinct triangles", async ({ page }) => {
    await page
      .getByTestId("fields")
      .getByTestId("date")
      .locator("input")
      .click();
    const year = page.locator(
      ".bx--date-picker__calendar--open .bx--date-picker__year",
    );
    await year.hover();
    for (const [direction, side] of [
      ["up", "bottom"],
      ["down", "top"],
    ] as const) {
      const step = `.bx--date-picker__calendar--open .bx--date-picker__year-step--${direction}`;
      expect
        .soft(await triangleEdges(page, step, "::after"), step)
        .toEqual(triangleColors(side, system.CanvasText));
    }
  });

  test("tooltip caret keeps its triangle", async ({ page }) => {
    const caret = "#fc-tooltip .bx--tooltip__caret";
    await page.locator(caret).scrollIntoViewIfNeeded();
    expect(await triangleEdges(page, caret)).toEqual(
      triangleColors("bottom", system.CanvasText),
    );
  });

  test("inline and portal icon tooltips keep each caret direction", async ({
    page,
  }) => {
    for (const direction of ["top", "right", "bottom", "left"] as const) {
      const icon = `[data-testid="fc-icon-${direction}"]`;
      await page.locator(icon).hover();
      await expect(page.locator(icon)).toHaveClass(/bx--tooltip--visible/);
      expect
        .soft(await triangleEdges(page, icon, "::before"), icon)
        .toEqual(triangleColors(direction, system.CanvasText));

      await page.getByTestId(`fc-portal-${direction}`).hover();
      const caret = `[data-floating-direction="${direction}"] .bx--tooltip-portal__caret`;
      await expect(page.locator(caret)).toBeVisible();
      expect
        .soft(await triangleEdges(page, caret), caret)
        .toEqual(triangleColors(direction, system.CanvasText));
    }
  });

  test("definition tooltip keeps its triangle", async ({ page }) => {
    const trigger = '[data-testid="fc-definition"] .bx--tooltip__trigger';
    await page.locator(trigger).hover();
    await expect(page.locator(trigger)).toHaveClass(/bx--tooltip--visible/);
    expect(await triangleEdges(page, trigger, "::before")).toEqual(
      triangleColors("bottom", system.CanvasText),
    );
  });

  const selected = [
    [
      ".bx--tree-node--selected > .bx--tree-node__label",
      ".bx--tree-node:not(.bx--tree-node--selected):not(.bx--tree-node--disabled) > .bx--tree-node__label",
    ],
    [
      ".bx--toggle-button--pressed",
      ".bx--toggle-button:not(.bx--toggle-button--pressed):not(:disabled)",
    ],
    [
      ".bx--tag--selectable-selected",
      ".bx--tag--selectable:not(.bx--tag--selectable-selected)",
    ],
    [
      ".bx--chat-btn--quick-action--selected:not([disabled])",
      ".bx--chat-btn--quick-action:not(.bx--chat-btn--quick-action--selected):not([disabled])",
    ],
    [
      ".bx--content-switcher--selected",
      ".bx--content-switcher-btn:not(.bx--content-switcher--selected)",
    ],
    [
      ".bx--switcher__item-link--selected",
      ".bx--switcher__item-link:not(.bx--switcher__item-link--selected)",
    ],
    [
      ".bx--structured-list-row--selected",
      ".bx--structured-list-row:not(.bx--structured-list-row--selected)",
    ],
    [
      ".bx--data-table--selected td:last-of-type",
      ".bx--data-table tbody tr:not(.bx--data-table--selected) td:last-of-type",
    ],
    [
      ".bx--tabs__nav-link--selected",
      ".bx--tabs__nav-item--default .bx--tabs__nav-link",
    ],
    [
      "[data-testid=tabs-vertical] .bx--tabs__nav-link--selected",
      "[data-testid=tabs-vertical] .bx--tabs__nav-item--default .bx--tabs__nav-link",
    ],
    [
      "[data-testid=tabs-container] .bx--tabs__nav-link--selected",
      "[data-testid=tabs-container] .bx--tabs__nav-item--default .bx--tabs__nav-link",
    ],
    [
      ".bx--btn--icon-only.bx--btn--selected",
      ".bx--btn--icon-only:not(.bx--btn--selected)",
    ],
  ] as const;

  test("selected and pressed items fill with Highlight, also on hover", async ({
    page,
  }) => {
    for (const [on, off] of selected) {
      await page.hover(on);
      // Polled: a hover transition can still be running at the first read.
      await expect
        .poll(() => style(page, on), { message: on })
        .toMatchObject({
          background: system.Highlight,
          color: system.HighlightText,
        });
      expect
        .soft((await style(page, off)).background, off)
        .not.toBe(system.Highlight);
    }
  });

  // The cell's fill transitioned in from its unforced gray, so for a few
  // frames a just-selected row read HighlightText on a light fill.
  test("a DataTable row fills with Highlight as soon as it's selected", async ({
    page,
  }) => {
    const firstFrame = await page.evaluate(async () => {
      const row = document.querySelector(
        ".bx--data-table tbody tr:not(.bx--data-table--selected)",
      );
      row?.querySelector<HTMLInputElement>("input[type=checkbox]")?.click();
      await new Promise(requestAnimationFrame);
      const cell = row?.querySelector("td:last-of-type");
      if (!row?.classList.contains("bx--data-table--selected") || !cell) {
        throw new Error("the row did not select");
      }
      const s = getComputedStyle(cell);
      return { background: s.backgroundColor, color: s.color };
    });
    expect(firstFrame).toEqual({
      background: system.Highlight,
      color: system.HighlightText,
    });
  });

  test("the Truncate toggle reads as a link, also on hover", async ({
    page,
  }) => {
    const toggle = ".bx--text-truncate__toggle";
    // The toggle shows once the text measures as clipped.
    await page.locator(toggle).waitFor();
    expect
      .soft((await style(page, toggle)).color, toggle)
      .toBe(system.LinkText);
    await page.hover(toggle);
    expect
      .soft((await style(page, toggle)).color, toggle)
      .toBe(system.LinkText);
  });

  // A selected label is `HighlightText` on `Highlight`. Left forced, its text
  // gets a `Canvas` backplate the same color as `HighlightText` in both
  // contrast schemes, so the label vanished into a solid block.
  test("selected and pressed labels show on their fill", async ({ page }) => {
    // An icon-only button has no visible label.
    for (const [on] of selected.filter(([on]) => !on.includes("bx--btn"))) {
      expect.soft(await flatness(page, on), on).toBeLessThan(0.95);
    }
  });

  // An item that opts out of forcing to fill with Highlight must not
  // transition its colors: the fill and the text would start from their
  // unforced values, so for a few frames the item read HighlightText on a
  // light fill. `target` is the item before the change, or a late-mounted
  // one (a menu option); `settled` matches it once the state applies.
  const firstFrames: {
    name: string;
    // Runs before the sample starts, to reach the state before the change.
    prepare?: (page: Page) => Promise<unknown>;
    target: string;
    settled: string;
    // A descendant that holds the label, which reads HighlightText too.
    text?: string;
    act: (page: Page) => Promise<unknown>;
  }[] = [
    {
      name: "a pressed ToggleButtonGroup segment",
      target:
        ".bx--toggle-button:not(.bx--toggle-button--pressed):not(:disabled)",
      settled: ".bx--toggle-button--pressed",
      act: (page) =>
        page
          .locator(
            ".bx--toggle-button:not(.bx--toggle-button--pressed):not(:disabled)",
          )
          .first()
          .click(),
    },
    {
      name: "a selected chat quick action",
      target:
        ".bx--chat-btn--quick-action:not(.bx--chat-btn--quick-action--selected):not([disabled])",
      settled: ".bx--chat-btn--quick-action--selected",
      // The fixture's chips are static, so apply the state they take.
      act: (page) =>
        page.evaluate(() =>
          document
            .querySelector(
              ".bx--chat-btn--quick-action:not(.bx--chat-btn--quick-action--selected):not([disabled])",
            )
            ?.classList.add("bx--chat-btn--quick-action--selected"),
        ),
    },
    {
      name: "a selected ContentSwitcher switch",
      target: ".bx--content-switcher-btn:not(.bx--content-switcher--selected)",
      settled: ".bx--content-switcher--selected",
      act: (page) =>
        page
          .locator(
            ".bx--content-switcher-btn:not(.bx--content-switcher--selected)",
          )
          .first()
          .click(),
    },
    {
      name: "a selected StructuredList row",
      target:
        ".bx--structured-list-row:not(.bx--structured-list-row--selected)",
      settled: ".bx--structured-list-row--selected",
      act: (page) =>
        page
          .locator(
            ".bx--structured-list-row:not(.bx--structured-list-row--selected)",
          )
          .first()
          .click(),
    },
    {
      name: "a selected Tab",
      target: ".bx--tabs__nav-item--default .bx--tabs__nav-link",
      settled: ".bx--tabs__nav-link--selected",
      act: (page) =>
        page
          .locator(".bx--tabs__nav-item--default .bx--tabs__nav-link")
          .first()
          .click(),
    },
    {
      name: "a selected icon-only Button",
      // The fixture's button is static: take its state off, let any
      // transition finish, and put it back.
      prepare: (page) =>
        page.evaluate(async () => {
          const el = document.querySelector(
            ".bx--btn--icon-only.bx--btn--selected",
          );
          el?.setAttribute("data-first-frame", "");
          el?.classList.remove("bx--btn--selected");
          await new Promise(requestAnimationFrame);
          await Promise.all(el?.getAnimations().map((a) => a.finished) ?? []);
        }),
      target: ".bx--btn--icon-only[data-first-frame]",
      settled: ".bx--btn--selected",
      act: (page) =>
        page.evaluate(() =>
          document
            .querySelector(".bx--btn--icon-only[data-first-frame]")
            ?.classList.add("bx--btn--selected"),
        ),
    },
    {
      name: "a pressed ActionBar button",
      prepare: (page) => page.goto("/action-bar.html"),
      target: ".bx--action-bar__button[aria-pressed=false]",
      settled: ".bx--action-bar__button--pressed",
      act: (page) =>
        page
          .locator(".bx--action-bar__button[aria-pressed=false]")
          .first()
          .click(),
    },
    {
      name: "a chosen SurveyScale option",
      prepare: (page) => page.goto("/survey-scale.html"),
      target:
        ".bx--survey-scale__input:not(:checked):not(:disabled) + .bx--survey-scale__content",
      settled: ".bx--survey-scale__input:checked + .bx--survey-scale__content",
      act: (page) =>
        page
          .locator(
            ".bx--survey-scale__input:not(:checked):not(:disabled) + .bx--survey-scale__content",
          )
          .first()
          .click(),
    },
    {
      name: "a selected ContainedListItem",
      prepare: (page) => page.goto("/contained-list.html"),
      target:
        ".bx--contained-list-item--clickable:not(.bx--contained-list-item--selected) .bx--contained-list-item__content",
      settled:
        ".bx--contained-list-item--selected .bx--contained-list-item__content",
      // The fixture's items are static, so apply the state they take.
      act: (page) =>
        page.evaluate(() =>
          document
            .querySelector(
              ".bx--contained-list-item--clickable:not(.bx--contained-list-item--selected)",
            )
            ?.classList.add("bx--contained-list-item--selected"),
        ),
    },
    {
      name: "a selected HeaderSearch result",
      prepare: async (page) => {
        await page.click(".bx--header__search .bx--header-search-button");
        await expect(
          page.locator(".bx--header-search-menu-item").first(),
        ).toBeVisible();
      },
      target:
        ".bx--header-search-menu-item:not(.bx--header-search-menu-item--selected)",
      settled: ".bx--header-search-menu-item--selected",
      act: (page) => page.keyboard.press("ArrowDown"),
    },
    {
      name: "a focused OverflowMenu option",
      target: ".bx--overflow-menu-options__btn",
      settled: ".bx--overflow-menu-options__btn:focus",
      act: (page) => page.focus(".bx--overflow-menu-options__btn"),
    },
    ...(
      [
        ["Dropdown", "dropdown", ".bx--list-box__field"],
        ["ComboBox", "combobox", "input"],
        ["MultiSelect", "multiselect", ".bx--list-box__field"],
      ] as const
    ).map(([name, field, trigger]) => {
      const scope = `[data-testid=fields] [data-testid=${field}]`;
      const highlighted = `${scope} .bx--list-box__menu-item--highlighted`;
      return {
        name: `a highlighted ${name} option`,
        // A menu opens with its first option highlighted in place, so move the
        // highlight to the next one.
        prepare: async (page: Page) => {
          await page.focus(`${scope} ${trigger}`);
          // The first press opens the menu; ComboBox highlights on the second.
          await expect(async () => {
            await page.keyboard.press("ArrowDown");
            await expect(page.locator(highlighted)).toBeVisible({
              timeout: 500,
            });
          }).toPass();
        },
        target: `${highlighted} + .bx--list-box__menu-item`,
        settled: ".bx--list-box__menu-item--highlighted",
        text: ".bx--list-box__menu-item__option",
        act: (page: Page) => page.keyboard.press("ArrowDown"),
      };
    }),
  ];

  for (const scheme of ["light", "dark"] as const) {
    test.describe(`first frame, ${scheme}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        system = await systemColors(page);
      });

      test.afterEach(async ({ page }) => {
        await page.emulateMedia({ colorScheme: null });
      });

      for (const { name, prepare, target, settled, text, act } of firstFrames) {
        test(`${name} fills with Highlight on the first frame`, async ({
          page,
        }) => {
          await prepare?.(page);
          await page.evaluate(
            ([target, settled, text]) => {
              const marked = document.querySelector(target);
              marked?.scrollIntoView({ block: "center" });
              const sample = new Promise((resolve) => {
                const tick = () => {
                  const el = marked ?? document.querySelector(target);
                  if (!el?.matches(settled)) return requestAnimationFrame(tick);
                  const s = getComputedStyle(el);
                  resolve({
                    background: s.backgroundColor,
                    color: s.color,
                    ...(text && {
                      text: getComputedStyle(el.querySelector(text) ?? el)
                        .color,
                    }),
                  });
                };
                requestAnimationFrame(tick);
              });
              Object.assign(window, { __firstFrame: sample });
            },
            [target, settled, text] as const,
          );
          await act(page);
          const frame = await page.evaluate(
            () =>
              (window as unknown as { __firstFrame: Promise<unknown> })
                .__firstFrame,
          );
          expect(frame).toEqual({
            background: system.Highlight,
            color: system.HighlightText,
            ...(text && { text: system.HighlightText }),
          });
        });
      }
    });
  }

  test("a selected TreeViewGrid row fills, with its toggle in HighlightText", async ({
    page,
  }) => {
    const cell = "[data-tree-row-id=g-selected] td:first-child";
    expect((await style(page, cell)).background).toBe(system.Highlight);
    expect((await style(page, `${cell} .bx--tree-grid__toggle`)).color).toBe(
      system.HighlightText,
    );
  });

  test("a disabled TreeViewGrid row reads GrayText", async ({ page }) => {
    const selectors = [
      "[data-tree-row-id=g-disabled] td:first-child",
      "[data-tree-row-id=g-disabled] td:last-child",
    ];
    const colors = await Promise.all(
      selectors.map(async (selector) => (await style(page, selector)).color),
    );
    expect(colors).toEqual([system.GrayText, system.GrayText]);
  });

  test("disabled items read GrayText, also on hover", async ({ page }) => {
    for (const selector of [
      ".bx--tree-node--disabled > .bx--tree-node__label",
      ".bx--toggle-button:disabled",
      ".bx--chat-btn--quick-action:not(.bx--chat-btn--quick-action--selected)[disabled]",
      ".bx--tabs__nav-item--disabled .bx--tabs__nav-link",
      "[data-testid=tabs-vertical] .bx--tabs__nav-item--disabled .bx--tabs__nav-link",
      "[data-testid=tabs-container] .bx--tabs__nav-item--disabled .bx--tabs__nav-link",
      ".bx--tag--disabled",
      ".bx--tile--clickable.bx--link--disabled",
      ".bx--tile--selectable.bx--tile--disabled",
      ".bx--edit-in-place--disabled .bx--edit-in-place__text-input",
      ".bx--card--disabled",
      ".bx--card--disabled .bx--card__label",
      ".bx--card--disabled .bx--card__title-text-row",
      ".bx--menu-option--disabled .bx--menu-option__label",
      ".bx--menu-option--disabled .bx--menu-option__info",
    ]) {
      await page.hover(selector, { force: true });
      await expect
        .poll(async () => (await style(page, selector)).color, {
          message: selector,
        })
        .toBe(system.GrayText);
      const { background } = await style(page, selector);
      expect.soft(background, selector).not.toBe(system.Highlight);
    }
  });

  test("only the focus ring draws a second line around a selectable tag", async ({
    page,
  }) => {
    const rest =
      ".bx--tag--selectable:not(.bx--tag--selectable-selected):not(.bx--tag--disabled)";
    expect((await style(page, rest)).outline).toMatch(/^none /);
    await page.focus(rest);
    const focused = await style(page, rest);
    expect(focused.outline).toBe("solid 2px");
    expect(focused.outlineColor).toBe(system.CanvasText);

    const disabled = await style(
      page,
      ".bx--tag--selectable-selected.bx--tag--disabled",
    );
    expect(disabled.outline).toBe("solid 1px");
    expect(disabled.outlineColor).toBe(system.GrayText);
  });

  // Forced colors leave an SVG fill alone, so the icon's token blue would
  // stay on a dark Canvas.
  test("clickable tile icons follow the tile's text, or GrayText when disabled", async ({
    page,
  }) => {
    const [tile, disabled] = await page.evaluate(() =>
      [
        ".bx--tile--clickable:not(.bx--link--disabled)",
        ".bx--tile--clickable.bx--link--disabled",
      ].map((selector) => {
        const icon = document.querySelector(`${selector} .bx--tile--icon`);
        if (!icon?.parentElement) throw new Error(`no ${selector} icon`);
        return {
          color: getComputedStyle(icon.parentElement).color,
          fill: getComputedStyle(icon).fill,
        };
      }),
    );
    expect.soft(tile.fill).toBe(tile.color);
    expect.soft(disabled.fill).toBe(system.GrayText);
  });

  // A card's edge is its fill, which forced colors drop, so every card
  // draws a CanvasText outline over its border. A clickable card's icon
  // follows its text. A disabled card reads GrayText, edge and icon too.
  test("cards keep an edge, and clickable card icons follow the text", async ({
    page,
  }) => {
    const [card, disabled, still] = await page.evaluate(() =>
      ["card", "card-disabled", "card-static"].map((id) => {
        const card = document.querySelector(`[data-testid=${id}]`);
        if (!card) throw new Error(`no ${id}`);
        const style = getComputedStyle(card);
        const icon = card.querySelector(".bx--card__clickable-footer svg");
        return {
          border: style.borderLeftColor,
          outline: `${style.outlineStyle} ${style.outlineColor}`,
          color: style.color,
          fill: icon ? getComputedStyle(icon).fill : null,
        };
      }),
    );
    expect.soft(card.outline).toBe(`solid ${system.CanvasText}`);
    expect.soft(card.fill).toBe(card.color);
    expect.soft(still.outline).toBe(`solid ${system.CanvasText}`);
    expect.soft(disabled).toMatchObject({
      border: system.GrayText,
      outline: `solid ${system.GrayText}`,
      fill: system.GrayText,
    });
  });

  // A side panel's shadow and AI edge drop, so it draws a CanvasText
  // outline. Its resize line is a fill, so it reads Highlight on hover.
  test("a side panel keeps an edge, and its resize line reads Highlight", async ({
    page,
  }) => {
    // A click would leave later tests' scripted focus without a ring.
    await page.getByTestId("side-panel-open").press("Enter");
    await expect(page.locator(".bx--side-panel")).toBeVisible();
    expect
      .soft(await style(page, ".bx--side-panel"))
      .toMatchObject({ outline: "solid 1px", outlineColor: system.CanvasText });

    // The panel slides in a few frames after it shows, which would carry
    // the resize line out from under a pointer placed before the slide.
    await page
      .locator(".bx--side-panel")
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await page.hover(".bx--side-panel__resize-handle");
    await expect
      .poll(
        async () =>
          (await style(page, ".bx--side-panel__resize-handle", "::after"))
            .background,
      )
      .toBe(system.Highlight);
  });

  // The AI label's gradient callout edge drops, so the callout draws a
  // CanvasText outline on Canvas. The button keeps its forced border.
  test("an AI label keeps its border, and its callout keeps an edge", async ({
    page,
  }) => {
    // Firefox forces a button's border to ButtonBorder, Chromium to
    // CanvasText; either keeps it visible.
    expect
      .soft([system.CanvasText, system.ButtonBorder])
      .toContain(
        (await style(page, ".bx--ai-label .bx--toggletip-button")).borderColor,
      );

    await page.locator(".bx--ai-label .bx--toggletip-button").press("Enter");
    const callout = ".bx--ai-label-popover .bx--popover-contents";
    await expect(page.locator(callout)).toBeVisible();
    expect.soft(await style(page, callout)).toMatchObject({
      background: system.Canvas,
      outline: "solid 1px",
      outlineColor: system.CanvasText,
    });
  });

  // The empty and the checked box differ only in shape and fill, and the
  // forced border is the same either way, so the fill carries the state.
  test("selectable tile checkboxes follow the text, fill with Highlight when selected, or read GrayText when disabled", async ({
    page,
  }) => {
    const states = await page.evaluate(() =>
      [
        ".bx--tile--selectable:not(.bx--tile--is-selected):not(.bx--tile--disabled)",
        ".bx--tile--is-selected:not(.bx--tile--disabled)",
        ".bx--tile--disabled:not(.bx--tile--is-selected)",
        ".bx--tile--disabled.bx--tile--is-selected",
      ].map((selector) => {
        const box = document.querySelector(
          `${selector} .bx--tile__checkmark--persistent`,
        );
        const icon = box?.querySelector("svg");
        if (!box || !icon) throw new Error(`no ${selector} checkbox`);
        return {
          color: getComputedStyle(box).color,
          fill: getComputedStyle(icon).fill,
          opacity: getComputedStyle(box).opacity,
        };
      }),
    );
    const [unselected, selected, disabled, disabledSelected] = states;
    for (const state of states) expect.soft(state.opacity).toBe("1");
    expect.soft(unselected.fill).toBe(unselected.color);
    expect.soft(selected.fill).toBe(system.Highlight);
    expect.soft(disabled.fill).toBe(system.GrayText);
    expect.soft(disabledSelected.fill).toBe(system.GrayText);
  });

  test("a chosen quick action keeps Highlight when disabled", async ({
    page,
  }) => {
    const chosen = ".bx--chat-btn--quick-action--selected[disabled]";
    await page.hover(chosen, { force: true });
    expect(await style(page, chosen)).toMatchObject({
      background: system.Highlight,
      color: system.HighlightText,
    });
  });

  // [focus target, element drawing the ring, pseudo-element, ring color]
  const rings: [string, string, string | undefined, SystemColor][] = [
    [
      ".bx--tree-node--selected",
      ".bx--tree-node--selected > .bx--tree-node__label",
      undefined,
      "HighlightText",
    ],
    [
      ".bx--toggle-button--pressed",
      ".bx--toggle-button--pressed",
      undefined,
      "HighlightText",
    ],
    [
      ".bx--toggle-button:not(.bx--toggle-button--pressed)",
      ".bx--toggle-button:not(.bx--toggle-button--pressed)",
      undefined,
      "CanvasText",
    ],
    [".bx--tag--selectable", ".bx--tag--selectable", undefined, "CanvasText"],
    [
      ".bx--content-switcher--selected",
      ".bx--content-switcher--selected",
      undefined,
      "HighlightText",
    ],
    [
      ".bx--switcher__item-link--selected",
      ".bx--switcher__item-link--selected",
      undefined,
      "HighlightText",
    ],
    [
      "#structured-selected",
      ".bx--structured-list-row--selected",
      undefined,
      "HighlightText",
    ],
    [".bx--toggle-input", ".bx--toggle__switch", "::before", "Highlight"],
    [
      ".bx--text-truncate--focusable",
      ".bx--text-truncate--focusable",
      undefined,
      "CanvasText",
    ],
    [
      ".bx--text-truncate__toggle",
      ".bx--text-truncate__toggle",
      undefined,
      "CanvasText",
    ],
    [".bx--header__name", ".bx--header__name", undefined, "Highlight"],
    [
      ".bx--header__menu-item",
      ".bx--header__menu-item",
      undefined,
      "Highlight",
    ],
    [
      ".bx--header__global .bx--header__action",
      ".bx--header__global .bx--header__action",
      undefined,
      "Highlight",
    ],
    ["#inline-edit", ".bx--edit-in-place--focused", undefined, "CanvasText"],
    ["[data-testid=card]", "[data-testid=card]", undefined, "CanvasText"],
  ];

  test("focus rings stay visible in a contrasting system color", async ({
    page,
  }) => {
    await page.locator(".bx--text-truncate__toggle").waitFor();
    for (const [target, ring, pseudo, color] of rings) {
      await page.focus(target);
      expect.soft(await style(page, ring, pseudo), target).toMatchObject({
        outline: "solid 2px",
        outlineColor: system[color],
      });
    }
  });

  test("progress fills and floating surfaces stand out from the page", async ({
    page,
  }) => {
    const bars = [
      ".bx--progress-bar__bar",
      ".bx--meter--success .bx--meter__bar",
      ".bx--meter--warning .bx--meter__bar",
      ".bx--meter--error .bx--meter__bar",
    ];
    // Floating surfaces lose the shadow that separated them from the page.
    const surfaces = [
      ".bx--progress-bar__track",
      ".bx--meter__track",
      ".bx--popover-contents",
      ".bx--popover--border .bx--popover-contents",
      ".bx--overflow-menu-options",
      ".bx--menu",
    ];
    const [barStyles, surfaceStyles] = await Promise.all([
      Promise.all(bars.map((bar) => style(page, bar))),
      Promise.all(surfaces.map((surface) => style(page, surface))),
    ]);
    bars.forEach((bar, i) => {
      expect.soft(barStyles[i].background, bar).toBe(system.Highlight);
    });
    surfaces.forEach((surface, i) => {
      expect.soft(surfaceStyles[i], surface).toMatchObject({
        outline: "solid 1px",
        outlineColor: system.CanvasText,
      });
    });

    // The Canvas caret would read as a gap in the outline; its edge stays.
    const carets = [
      // Toggletip keeps the v10 caret, so match the v11 caret only.
      ".bx--popover--caret:not(.bx--popover--border):not(.bx--toggletip-popover) .bx--popover-contents",
      ".bx--popover--caret.bx--popover--border:not(.bx--toggletip-popover) .bx--popover-contents",
    ];
    const caretStyles = await Promise.all(
      carets.map((caret) => style(page, caret, "::before")),
    );
    carets.forEach((caret, i) => {
      expect.soft(caretStyles[i].background, caret).toBe(system.CanvasText);
    });

    expect
      .soft(await style(page, ".bx--meter__threshold"))
      .toMatchObject({ background: system.CanvasText });
    expect
      .soft(
        await style(
          page,
          ".bx--progress-bar--indeterminate .bx--progress-bar__track",
          "::after",
        ),
      )
      .toMatchObject({ background: system.Highlight, backgroundImage: "none" });
  });

  // Forced colors keep SVG fills. A dark theme draws these edges in the light
  // fill color, which a light Canvas would swallow.
  test("shape indicator edges read CanvasText, also in a dark theme", async ({
    page,
  }) => {
    const edges = [
      ".bx--shape-indicator--medium path:first-of-type",
      ".bx--g100 .bx--shape-indicator--low path:nth-of-type(2)",
      ".bx--g100 .bx--shape-indicator--cautious path:first-of-type",
    ];
    const fills = await page.evaluate(
      (selectors) =>
        selectors.map((selector) => {
          const el = document.querySelector(selector);
          if (!el) throw new Error(`no ${selector}`);
          return getComputedStyle(el).fill;
        }),
      edges,
    );
    edges.forEach((edge, i) => {
      expect.soft(fills[i], edge).toBe(system.CanvasText);
    });
  });

  // The divider is a 1px background, which forced colors repaint as Canvas.
  test("the Splitter divider reads CanvasText, and Highlight on hover", async ({
    page,
  }) => {
    const separator = "[data-testid=splitter] .bx--splitter__separator";
    expect((await style(page, separator, "::after")).background).toBe(
      system.CanvasText,
    );

    // The hover class follows the pointer after a short delay.
    await page.locator(separator).hover();
    await expect(page.locator(separator)).toHaveClass(
      /bx--splitter__separator--hover/,
    );
    // The color transitions in.
    await expect
      .poll(async () => (await style(page, separator, "::after")).background)
      .toBe(system.Highlight);
  });

  // Forced colors keep SVG fills, so the theme's status colors stayed: blue
  // is about 2:1 on a black Canvas. The shapes already tell the kinds apart.
  test("icon indicators read CanvasText, and the warning glyph reads Canvas", async ({
    page,
  }) => {
    const fills = await page.evaluate(() => {
      const fill = (selector: string) => {
        const el = document.querySelector(
          `[data-testid=icon-indicators] ${selector}`,
        );
        if (!el) throw new Error(`no ${selector}`);
        return getComputedStyle(el).fill;
      };
      return {
        failed: fill(".bx--icon-indicator--failed"),
        succeeded: fill(".bx--icon-indicator--succeeded"),
        inProgress: fill(".bx--icon-indicator--in-progress"),
        pending: fill(".bx--icon-indicator--pending"),
        major: fill(".bx--icon-indicator--caution-major"),
        majorGlyph: fill(
          ".bx--icon-indicator--caution-major path:first-of-type",
        ),
        minor: fill(".bx--icon-indicator--caution-minor"),
        minorGlyph: fill(
          ".bx--icon-indicator--caution-minor path:first-of-type",
        ),
      };
    });
    const { majorGlyph, minorGlyph, ...shapes } = fills;
    for (const [kind, fill] of Object.entries(shapes)) {
      expect.soft(fill, kind).toBe(system.CanvasText);
    }
    expect.soft(majorGlyph, "caution-major glyph").toBe(system.Canvas);
    expect.soft(minorGlyph, "caution-minor glyph").toBe(system.Canvas);
  });

  // The base sheet's `svg` fill outranks a `fill="none"` attribute, which
  // turned an outline icon into a solid disc.
  test("an svg that sets fill none stays an outline", async ({ page }) => {
    const fill = await page.evaluate(() => {
      const el = document.querySelector("[data-testid=outline-svg]");
      if (!el) throw new Error("no outline svg");
      return getComputedStyle(el).fill;
    });
    expect(fill).toBe("none");
  });

  test("the active TableOfContents bar fills with Highlight", async ({
    page,
  }) => {
    // Wait for the measurement, so it can't put the class back below.
    await expect(page.locator(".bx--toc")).toHaveClass(/bx--toc--measured/);
    expect
      .soft((await style(page, ".bx--toc__bar")).background)
      .toBe(system.Highlight);
    // A theme's Highlight can sit close to its CanvasText, so the bar also
    // stands out by width: it's wider than the track it covers.
    const widths = await page.evaluate(() => {
      const bar = document.querySelector(".bx--toc__bar");
      const list = document.querySelector(".bx--toc__list");
      if (!bar || !list) throw new Error("no toc");
      return {
        bar: bar.getBoundingClientRect().width,
        track: Number.parseFloat(getComputedStyle(list).borderLeftWidth),
      };
    });
    expect.soft(widths.bar).toBeGreaterThan(widths.track);
    // Before its first measurement, the active row draws its own bar.
    await page.evaluate(() =>
      document.querySelector(".bx--toc")?.classList.remove("bx--toc--measured"),
    );
    expect
      .soft(
        (await style(page, ".bx--toc__item--active", "::before")).background,
      )
      .toBe(system.Highlight);
  });

  test("chat bubbles, typing dots and the streaming caret stay visible", async ({
    page,
  }) => {
    const agent = ".bx--chat-message:not(.bx--chat-message--me)";
    const me = ".bx--chat-message--me";
    expect
      .soft(await style(page, `${agent} .bx--chat-message__bubble`))
      .toMatchObject({ outline: "solid 1px", outlineColor: system.CanvasText });
    expect
      .soft((await style(page, `${me} .bx--chat-message__bubble`)).outline)
      .toMatch(/^none /);
    // The typing dots, then the streaming caret in either bubble.
    const marks: [string, string?][] = [
      [".bx--chat-message__dot"],
      ...[agent, me].map((from): [string, string] => [
        `${from}.bx--chat-message--streaming .bx--chat-message__bubble`,
        "::after",
      ]),
    ];
    const markStyles = await Promise.all(
      marks.map(([mark, pseudo]) => style(page, mark, pseudo)),
    );
    marks.forEach(([mark], i) => {
      expect.soft(markStyles[i].background, mark).toBe(system.CanvasText);
    });
  });

  test("disabled checkboxes read GrayText, box and check included", async ({
    page,
  }) => {
    for (const label of [
      ".bx--checkbox:disabled:not(:checked) + .bx--checkbox-label",
      ".bx--checkbox:disabled:checked + .bx--checkbox-label",
    ]) {
      await page.hover(label, { force: true });
      const [text, box, check] = await Promise.all([
        style(page, label),
        style(page, label, "::before"),
        style(page, label, "::after"),
      ]);
      expect.soft(text.color, label).toBe(system.GrayText);
      expect.soft(box.borderColor, `${label}::before`).toBe(system.GrayText);
      expect.soft(check.borderColor, `${label}::after`).toBe(system.GrayText);
    }
    const enabled = ".bx--checkbox:not(:disabled) + .bx--checkbox-label";
    expect
      .soft((await style(page, enabled, "::before")).borderColor, enabled)
      .toBe(system.CanvasText);
  });

  // Forced colors turn the red invalid ring into CanvasText, so color
  // alone can't mark the field. The icon carries it.
  test("an invalid InlineEdit keeps its warning icon", async ({ page }) => {
    const icon = ".bx--edit-in-place--invalid .bx--edit-in-place__warning-icon";
    expect.soft((await style(page, icon)).fill, icon).toBe(system.CanvasText);
  });

  test("the Toggletip icon reads ButtonText, also open and on hover", async ({
    page,
  }) => {
    const closed = ".bx--toggletip:not(.bx--toggletip--open) svg";
    const open = ".bx--toggletip--open .bx--toggletip-button svg";
    expect.soft((await style(page, open)).fill, open).toBe(system.ButtonText);
    await page.hover(closed);
    expect
      .soft((await style(page, closed)).fill, closed)
      .toBe(system.ButtonText);
  });

  test("the SearchMenu highlighted row fills with Highlight", async ({
    page,
  }) => {
    await page.getByRole("combobox", { name: "Search menu" }).focus();
    await page.keyboard.press("ArrowDown");
    const highlighted = ".bx--search-menu-item--highlighted";
    await page.hover(highlighted);
    expect.soft(await style(page, highlighted), highlighted).toMatchObject({
      background: system.Highlight,
      color: system.HighlightText,
    });
    const plain =
      ".bx--search-menu-item:not(.bx--search-menu-item--highlighted):not(.bx--search-menu-item--disabled)";
    expect
      .soft((await style(page, plain)).background, plain)
      .not.toBe(system.Highlight);
    const disabled = ".bx--search-menu-item--disabled";
    expect
      .soft((await style(page, disabled)).color, disabled)
      .toBe(system.GrayText);
    // The menu loses the shadow that separated it from the page.
    expect
      .soft(await style(page, ".bx--search-menu__menu"))
      .toMatchObject({ outline: "solid 1px", outlineColor: system.CanvasText });
  });

  test("UserAvatar circles and status dots keep a CanvasText edge", async ({
    page,
  }) => {
    expect
      .soft(await style(page, ".bx--user-avatar"), ".bx--user-avatar")
      .toMatchObject({ outline: "solid 1px", outlineColor: system.CanvasText });
    const dots = ["online", "away", "busy", "offline"].map(
      (status) => `.bx--user-avatar__status--${status}`,
    );
    const [online, away, busy, offline] = await Promise.all(
      dots.map((dot) => style(page, dot)),
    );
    for (const [i, dot] of [online, away, busy, offline].entries()) {
      expect.soft(dot, dots[i]).toMatchObject({
        outline: "solid 1px",
        outlineColor: system.CanvasText,
      });
    }
    // Each status differs by shape: online and busy are solid (busy with a
    // bar), away is half filled over Canvas, offline is an empty circle.
    const fills = [online, busy].map((dot) => dot.background);
    expect.soft(new Set([...fills, system.Canvas]).size).toBe(3);
    expect.soft(away.background, "away").toBe(system.Canvas);
    expect.soft(away.backgroundImage, "away").toMatch(/^linear-gradient/);
    expect
      .soft((await style(page, dots[2], "::after")).background, "busy bar")
      .not.toBe(busy.background);
    expect.soft(offline).toMatchObject({
      background: system.Canvas,
      borderColor: system.Canvas,
    });
  });

  // Forced colors drop the box shadows that divide contained tabs. Each
  // unselected link keeps a 1px frame in its own color instead, thinner
  // than the 2px focus ring. The selected tab's fill is its edge.
  test("contained Tabs keep an edge per tab, in both directions", async ({
    page,
  }) => {
    const links = page.locator(
      "[data-testid=tabs-container] .bx--tabs__nav-link",
    );
    // Overview, Logs (selected), Metrics, Alerts, Settings (disabled)
    const edges: (SystemColor | null)[] = [
      "LinkText",
      null,
      "LinkText",
      "LinkText",
      "GrayText",
    ];

    for (const dir of ["ltr", "rtl"] as const) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      const outlines = await links.evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el);
          return {
            outline: `${s.outlineStyle} ${s.outlineWidth}`,
            outlineColor: s.outlineColor,
          };
        }),
      );
      expect(outlines).toHaveLength(edges.length);
      edges.forEach((color, i) => {
        expect
          .soft(outlines[i], `${dir} tab ${i + 1}`)
          .toMatchObject(
            color
              ? { outline: "solid 1px", outlineColor: system[color] }
              : { outline: expect.stringMatching(/^none /) },
          );
      });
    }
  });

  // The focus reset leaves a transparent 2px outline on every resting tab.
  // Forced colors painted it, so each tab drew the focus ring and the
  // focused tab looked like the rest.
  test("Tabs draw a ring only on the focused tab", async ({ page }) => {
    for (const [tablist, name] of [
      [".bx--tabs--line [role=tablist]", "Tab"],
      ["[data-testid=tabs-container] [role=tablist]", "Metrics"],
    ] as const) {
      const scope = page.locator(tablist).first();
      await parity([scope]).toHold("ring");
      await scope.getByRole("tab", { name, exact: true }).focus();
      const widths = await scope
        .locator(".bx--tabs__nav-link")
        .evaluateAll((els) =>
          els.map((el) => {
            const s = getComputedStyle(el);
            return s.outlineStyle === "none" ? "0px" : s.outlineWidth;
          }),
        );
      expect
        .soft(
          widths.filter((width) => width === "2px"),
          tablist,
        )
        .toHaveLength(1);
    }
  });

  // Keys are drawn by the border of their box, also on a tooltip; keys inside
  // a button take the button's text color, GrayText when it's disabled.
  test("Kbd keeps its edge, and shortcut keys follow their button", async ({
    page,
  }) => {
    for (const [id, key] of [
      ["#fc-kbd", "#fc-kbd .bx--kbd__key"],
      ["#fc-kbd-tooltip", "#fc-kbd-tooltip .bx--kbd__platform"],
    ] as const) {
      expect
        .soft(await style(page, key), id)
        .toMatchObject({ borderColor: system.CanvasText });
      expect
        .soft(
          await page.$eval(key, (el) => getComputedStyle(el).borderLeftWidth),
          `${id} border width`,
        )
        .not.toBe("0px");
    }
    const ids = ["#fc-kbd-button", "#fc-kbd-button-disabled"];
    const pairs = await Promise.all(
      ids.map((id) =>
        Promise.all([style(page, id), style(page, `${id} .bx--kbd__key`)]),
      ),
    );
    pairs.forEach(([button, key], i) => {
      expect.soft(key, ids[i]).toMatchObject({ color: button.color });
    });
    expect
      .soft(await style(page, "#fc-kbd-button-disabled"))
      .toMatchObject({ color: system.GrayText });
  });

  // A button would read as ButtonText; "View all" looks and acts as a link.
  // The popover builds it on the first open.
  test("TagSet's View all reads as a link", async ({ page }) => {
    await page.click(".bx--tag-set-overflow__popover-trigger");
    expect
      .soft((await style(page, ".bx--tag-set-overflow__view-all")).color)
      .toBe(system.LinkText);
  });

  // Forced colors drop the code block's surface; table rules, the quote's
  // border and the divider are borders, which stay.
  test("Prose code blocks, tables, quotes and rules keep their edges", async ({
    page,
  }) => {
    const prose = '[data-testid="prose"]';
    expect
      .soft(await style(page, `${prose} pre`))
      .toMatchObject({ outline: "solid 1px", outlineColor: system.CanvasText });
    const edges = await page.evaluate((prose) => {
      const read = (selector: string, side: string) => {
        const el = document.querySelector(`${prose} ${selector}`);
        if (!el) throw new Error(`no ${selector}`);
        const s = getComputedStyle(el);
        return {
          color: s.getPropertyValue(`border-${side}-color`),
          width: s.getPropertyValue(`border-${side}-width`),
        };
      };
      return {
        th: read("th", "bottom"),
        td: read("td", "bottom"),
        blockquote: read("blockquote", "left"),
        hr: read("hr", "top"),
      };
    }, prose);
    for (const [element, edge] of Object.entries(edges)) {
      expect.soft(edge.color, element).toBe(system.CanvasText);
      expect.soft(edge.width, element).not.toBe("0px");
    }
  });

  test("a range drag shows both handles in their focus color", async ({
    page,
  }) => {
    const slider = page.getByTestId("range-slider-drag");
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.locator(".bx--slider__track").boundingBox();
    if (!box) throw new Error("missing track box");
    const y = box.y + box.height / 2;
    const icons = slider.locator(".bx--slider__thumb-icon--focus");
    const fills = () =>
      icons.evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el);
          return s.display === "none" ? "none" : s.fill;
        }),
      );

    await page.mouse.move(box.x + box.width * 0.4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, y, { steps: 2 });
    // Forced colors keep SVG fills, so the icon swap still marks both
    // handles while neither holds focus.
    const [lower, upper] = await fills();
    await page.mouse.up();
    expect.soft(lower).toBe(upper);
    expect.soft(lower).not.toBe("none");
    expect.soft(lower).not.toBe(system.Canvas);
  });

  // The action's ring is a box-shadow, which forced colors drop, so the
  // button's own forced-colors outline has to win. Its edge is the
  // browser's button border, ButtonBorder: ButtonText in Chromium, a mid
  // gray in Firefox.
  test("a toast action keeps its edge and a Highlight focus ring", async ({
    page,
  }) => {
    const action = ".bx--toast-notification__action-button";
    expect.soft(await style(page, action)).toMatchObject({
      borderColor: system.ButtonBorder,
      color: system.ButtonText,
    });
    await page.focus(action);
    expect.soft(await style(page, action)).toMatchObject({
      outline: "solid 1px",
      outlineColor: system.Highlight,
    });
  });

  // A field's resting outline is `transparent`, which forced colors paint
  // as a 2px `CanvasText` ring, so a 2px `Highlight` focus ring changed
  // only the color. Some palettes draw `Highlight` close to `CanvasText`.
  // [field, element drawing the ring, pseudo-element]
  const fieldRings: [string, string, string?][] = [
    ["text", "input"],
    ["password", "input"],
    ["number", "input"],
    ["textarea", "textarea"],
    ["search", "input"],
    ["select", "select"],
    ["combobox", "input"],
    ["dropdown", ".bx--list-box__field"],
    ["multiselect", ".bx--list-box__field--wrapper--input-focused"],
    ["multiselect-filterable", ".bx--list-box__field--wrapper--input-focused"],
    ["date", "input"],
    ["time", "input"],
    ["tags", ".bx--tag-input"],
    ["copy", "input"],
    ["pin", "input"],
  ];
  const fluidRings: [string, string, string?][] = [
    ["text", "input"],
    ["password", "input"],
    ["number", ".bx--number"],
    ["textarea", ".bx--text-area__wrapper", "::after"],
    ["search", "input"],
    ["select", ".bx--select-input__wrapper"],
    ["combobox", ".bx--list-box__field--wrapper--input-focused"],
    ["dropdown", ".bx--list-box__field--wrapper--input-focused"],
    ["multiselect", ".bx--list-box__field--wrapper--input-focused"],
    ["date", "input"],
    ["time", ".bx--time-picker__input .bx--text-input__field-wrapper"],
    ["copy", "input"],
    ["pin", "input"],
  ];

  test("fields focus with a 4px Highlight ring", async ({ page }) => {
    for (const [group, rings] of [
      ["fields", fieldRings],
      ["fluid-fields", fluidRings],
    ] as const) {
      for (const [field, ring, pseudo] of rings) {
        const scope = `[data-testid=${group}] [data-testid=${field}]`;
        const target = `${scope} :is(input:not([type=hidden]):not([tabindex="-1"]), textarea, select, [role=combobox])`;
        await page.locator(target).first().focus();
        expect
          .soft(
            await style(page, `${scope} ${ring}`, pseudo),
            `${group} ${field}`,
          )
          .toMatchObject({
            outline: "solid 4px",
            outlineColor: system.Highlight,
          });
      }
    }
  });

  // The clear button sits over the field's inline end, and forced colors
  // painted its transparent resting outline as a 2px CanvasText box, and its
  // start-edge strip and hover fill as Canvas, on top of the field's 4px
  // Highlight ring.
  // A variant's border is transparent, which forced colors paint
  // CanvasText, so the field keeps its edge.
  test("fill and ghost Search fields keep their bottom edge", async ({
    page,
  }) => {
    for (const name of ["Fill search", "Ghost search"]) {
      const edge = await page
        .getByRole("searchbox", { name })
        .evaluate((el) => getComputedStyle(el).borderBottomColor);
      expect.soft(edge, name).toBe(system.CanvasText);
    }
  });

  test("a Search focus ring runs past its clear button", async ({ page }) => {
    for (const group of ["fields", "fluid-fields"]) {
      const scope = `[data-testid=${group}] [data-testid=search]`;
      const close = `${scope} .bx--search-close`;
      const settled = () =>
        page.$eval(close, (el) =>
          el.getAnimations().every((a) => a.playState === "finished"),
        );
      await page.fill(`${scope} input`, "us-east");
      // The clear button fades in.
      await expect.poll(settled).toBe(true);
      expect
        .soft(await ringShare(page, `${scope} input`, system), group)
        .toBe(1);
      await page.hover(close);
      await expect.poll(settled).toBe(true);
      expect
        .soft(await ringShare(page, `${scope} input`, system), `${group} hover`)
        .toBe(1);
      await page.mouse.move(0, 0);
      await page.focus(close);
      expect
        .soft(await style(page, close), `${group} clear button focus`)
        .toMatchObject({ outline: "solid 2px" });
      await page.fill(`${scope} input`, "");
    }
  });

  // The menu drew its 1px edge outside its own box, 1px past the field's
  // sides and over the last row of the field's focus ring, and the field
  // drew a 1px edge outside its 2px resting box.
  test("an open list box's menu lines up with its field", async ({ page }) => {
    const canvas = system.Canvas;
    const text = system.CanvasText;
    for (const [field, trigger] of [
      ["dropdown", ".bx--list-box__field"],
      ["combobox", "input"],
      ["multiselect", ".bx--list-box__field"],
    ]) {
      const scope = `[data-testid=fields] [data-testid=${field}]`;
      await page.click(`${scope} ${trigger}`);
      const option = page.locator(`${scope} .bx--list-box__menu-item`).nth(2);
      await expect(option).toBeVisible();
      await page.mouse.move(0, 0);
      const box = await page.locator(`${scope} ${trigger}`).boundingBox();
      const row = await option.boundingBox();
      if (!box || !row) throw new Error(`no ${field} box`);
      const [fieldRow = [], optionRow = [], ringRow = []] = await pixelRows(
        page,
        box.x - 4,
        box.width / 2,
        [
          box.y + box.height / 2,
          row.y + row.height / 2,
          box.y + box.height - 1,
        ],
      );
      const edge = (pixels: string[]) => pixels.findIndex((c) => c !== canvas);
      expect.soft(edge(optionRow), `${field} menu edge`).toBe(edge(fieldRow));
      expect.soft(ringRow.at(-1), `${field} ring`).not.toBe(text);
      await page.keyboard.press("Escape");
    }
  });

  // The outline is inset, so a selected row's fill, forced to the page
  // color, cut it.
  test("a selected option keeps the menu's edge", async ({ page }) => {
    const scope = "[data-testid=fields] [data-testid=multiselect]";
    await page.click(`${scope} .bx--list-box__field`);
    const options = page.locator(`${scope} .bx--list-box__menu-item`);
    await options.nth(1).click();
    await options.nth(2).hover();
    await expect(options.nth(1)).toHaveClass(/--active/);
    await page.mouse.move(0, 0);
    await expect(options.nth(1)).not.toHaveClass(/--highlighted/);
    const row = await options.nth(1).boundingBox();
    const plain = await options.nth(0).boundingBox();
    if (!row || !plain) throw new Error("no option boxes");
    const [selectedRow, plainRow] = await pixelRows(page, row.x - 2, 8, [
      row.y + row.height / 2,
      plain.y + plain.height / 2,
    ]);
    expect(plainRow).toContain(system.CanvasText);
    expect(selectedRow).toEqual(plainRow);
  });

  // The highlight was a tint, or a ring the rows' own edges matched.
  test("a list box's highlighted option fills with Highlight", async ({
    page,
  }) => {
    for (const [field, trigger] of [
      ["dropdown", ".bx--list-box__field"],
      ["combobox", "input"],
      ["multiselect", ".bx--list-box__field"],
      ["treeselect", ".bx--list-box__field"],
    ]) {
      const scope = `[data-testid=fields] [data-testid=${field}]`;
      await page.focus(`${scope} ${trigger}`);
      const highlighted = `${scope} .bx--list-box__menu-item--highlighted`;
      // The first press opens the menu; ComboBox highlights on the second.
      await expect(async () => {
        await page.keyboard.press("ArrowDown");
        await expect(page.locator(highlighted)).toBeVisible({ timeout: 500 });
      }).toPass();
      expect.soft(await style(page, highlighted), field).toMatchObject({
        background: system.Highlight,
        color: system.HighlightText,
      });
      expect
        .soft(
          (await style(page, `${highlighted} .bx--list-box__menu-item__option`))
            .color,
          field,
        )
        .toBe(system.HighlightText);
      expect.soft(await flatness(page, highlighted), field).toBeLessThan(0.95);
      if (field === "treeselect") {
        expect
          .soft(
            (await style(page, `${highlighted} .bx--tree-select__toggle svg`))
              .fill,
            field,
          )
          .toBe(system.HighlightText);
      }
      if (field === "multiselect" || field === "treeselect") {
        const checkbox = `${highlighted} .bx--checkbox-label`;
        expect
          .soft((await style(page, checkbox, "::before")).borderColor, field)
          .toBe(system.HighlightText);
      }
      await page.keyboard.press("Escape");
    }
  });

  // Each option's transparent bottom border was forced to CanvasText on
  // top of the next option's divider, so every divider read twice as thick.
  test("a list box draws one line between options", async ({ page }) => {
    for (const [field, trigger] of [
      ["dropdown", ".bx--list-box__field"],
      ["combobox", "input"],
      ["multiselect", ".bx--list-box__field"],
    ]) {
      const scope = `[data-testid=fields] [data-testid=${field}]`;
      await page.click(`${scope} ${trigger}`);
      const options = page.locator(`${scope} .bx--list-box__menu-item__option`);
      await expect(options.nth(2)).toBeVisible();
      // Lines between each option and the next: its bottom edge plus the
      // next one's top edge.
      const lines = await options.evaluateAll((els) => {
        const drawn = (style: string, width: string) =>
          style !== "none" && style !== "hidden" && width !== "0px" ? 1 : 0;
        const edges = els.map((el) => {
          const s = getComputedStyle(el);
          return {
            top: drawn(s.borderTopStyle, s.borderTopWidth),
            bottom: drawn(s.borderBottomStyle, s.borderBottomWidth),
          };
        });
        return edges
          .slice(1)
          .map((edge, i) => (edges[i]?.bottom ?? 0) + edge.top);
      });
      expect.soft(lines, field).toEqual([1, 1]);
      await page.keyboard.press("Escape");
    }
  });

  test("an OverflowMenu option and a HeaderSearch result fill with Highlight when highlighted", async ({
    page,
  }) => {
    const option = ".bx--overflow-menu-options__btn";
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
    });
    // The transparent resting outline is forced to a visible color.
    expect
      .soft((await style(page, option)).outline, "at rest")
      .toMatch(/^none/);
    await page.focus(option);
    expect.soft(await style(page, option), option).toMatchObject({
      background: system.Highlight,
      color: system.HighlightText,
    });
    expect.soft(await flatness(page, option), option).toBeLessThan(0.95);

    await page.click(".bx--header__search .bx--header-search-button");
    await page.keyboard.press("ArrowDown");
    const result = ".bx--header-search-menu-item--selected";
    expect.soft(await style(page, result), result).toMatchObject({
      background: system.Highlight,
      color: system.HighlightText,
    });
    expect.soft(await flatness(page, result), result).toBeLessThan(0.95);
  });

  // A transparent resting outline is forced to a visible color, so a list
  // with a menu per row drew a box on every row.
  test("an OverflowMenu trigger draws a ring only when focused or open", async ({
    page,
  }) => {
    const edges = (selector: string) =>
      page.evaluate((selector) => {
        const el = document.querySelector(selector);
        if (!el) throw new Error(`no ${selector}`);
        const s = getComputedStyle(el);
        return {
          border: s.borderTopStyle,
          outline: s.outlineStyle,
          outlineWidth: s.outlineWidth,
          outlineColor: s.outlineColor,
        };
      }, selector);
    const ring = (color: SystemColor) => ({
      outline: "solid",
      outlineWidth: "2px",
      outlineColor: system[color],
    });

    for (const trigger of ["#fc-overflow-1", "#fc-overflow-2"]) {
      expect.soft(await edges(trigger), trigger).toMatchObject({
        border: "none",
        outline: "none",
      });
    }

    await page.focus("#fc-overflow-1");
    expect
      .soft(await edges("#fc-overflow-1"), "focused")
      .toMatchObject(ring("Highlight"));
    expect
      .soft(await edges("#fc-overflow-2"), "beside the focused trigger")
      .toMatchObject({ outline: "none" });

    await page.click("#fc-overflow-2");
    await expect(page.locator("#fc-overflow-2")).toHaveClass(
      /bx--overflow-menu--open/,
    );
    expect
      .soft(await edges("#fc-overflow-2"), "open")
      .toMatchObject(ring("CanvasText"));
    await page.keyboard.press("Escape");
  });

  // The underline is a background fill, which forced colors repaint.
  test("the current PaginationNav page keeps its underline", async ({
    page,
  }) => {
    expect(
      (await style(page, ".bx--pagination-nav__page--active", "::after"))
        .background,
    ).toBe(system.Highlight);
  });

  test("chat day dividers keep their lines", async ({ page }) => {
    const lines = await page.evaluate(() =>
      ["::before", "::after"].map((pseudo) => {
        const divider = document.querySelector(".bx--chat-divider");
        if (!divider) throw new Error("no .bx--chat-divider");
        const s = getComputedStyle(divider, pseudo);
        return `${s.borderTopStyle} ${s.borderTopWidth} ${s.borderTopColor}`;
      }),
    );
    for (const line of lines) {
      expect.soft(line).toBe(`solid 1px ${system.CanvasText}`);
    }
  });

  // Forced colors leave an SVG fill alone. These rules outranked the base
  // sheet's `svg { fill: ButtonText }`, so their icons kept a token color.
  // [icon, color]
  const icons: [string, SystemColor][] = [
    [".bx--header__global .bx--header__action > svg", "ButtonText"],
    [
      "[data-testid=fluid-fields] [data-testid=search] .bx--search-magnifier-icon",
      "ButtonText",
    ],
    ["[data-testid=toolbar-search] .bx--search-magnifier-icon", "ButtonText"],
    [
      "[data-testid=toolbar-search] .bx--search--disabled .bx--search-magnifier-icon",
      "GrayText",
    ],
    [
      "[data-testid=fields] [data-testid=copy] .bx--snippet__icon",
      "ButtonText",
    ],
    [
      "[data-testid=icons] .bx--content-switcher-btn:not(.bx--content-switcher--selected) svg",
      "ButtonText",
    ],
    [".bx--disclosure__arrow", "ButtonText"],
    ["[data-testid=icons] .bx--progress-step--complete svg", "ButtonText"],
    ["[data-testid=icons] .bx--progress-step--incomplete svg", "ButtonText"],
    [
      "[data-testid=icons] .bx--tabs__nav-item--default .bx--tabs__nav-item--close-icon svg",
      "ButtonText",
    ],
    [".bx--tile__chevron svg", "ButtonText"],
    ["[data-testid=icons] .bx--toggle-button svg", "ButtonText"],
    ["[data-testid=batch-actions] .bx--btn__icon", "ButtonText"],
    [
      "[data-testid=batch-actions] .bx--btn:disabled .bx--btn__icon",
      "GrayText",
    ],
    ["[data-testid=disabled-icon-buttons] .bx--btn__icon", "GrayText"],
    ["[data-testid=disabled-icon-buttons] .bx--btn__icon-slot svg", "GrayText"],
    [
      "[data-testid=disabled-icon-buttons] .bx--btn--selected .bx--btn__icon",
      "HighlightText",
    ],
    ["[data-testid=icons] .bx--tree-node__icon", "ButtonText"],
    ["[data-testid=icons] .bx--tree-parent-node__toggle-icon", "ButtonText"],
    [
      "[data-testid=range-slider-drag] .bx--slider__thumb-icon:not(.bx--slider__thumb-icon--focus)",
      "ButtonText",
    ],
    [
      "[data-testid=icons] .bx--tile--is-selected .bx--tile__checkmark svg",
      "Highlight",
    ],
    [
      "[data-testid=icons] .bx--select--readonly .bx--select__arrow",
      "GrayText",
    ],
    [
      "[data-testid=icons] .bx--date-picker-input__wrapper--readonly .bx--date-picker__icon",
      "GrayText",
    ],
    [
      "[data-testid=icons] .bx--dropdown--readonly .bx--list-box__menu-icon svg",
      "GrayText",
    ],
    ["[data-testid=icons] .bx--number__controls svg", "GrayText"],
  ];

  test("icons read ButtonText, or GrayText when disabled or read-only", async ({
    page,
  }) => {
    const fills = await page.evaluate(
      (selectors) =>
        selectors.map((selector) => {
          const el = document.querySelector(selector);
          if (!el) throw new Error(`no ${selector}`);
          return getComputedStyle(el).fill;
        }),
      icons.map(([icon]) => icon),
    );
    icons.forEach(([icon, color], i) => {
      expect.soft(fills[i], icon).toBe(system[color]);
    });
  });
});

// The subtle read-only border is a color cue that forced colors erases, so
// the read-only icon, or the steppers' disabled color, has to carry the state.
test("forced colors: read-only fields keep a non-color cue", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/readonly-fields.html");
  await expect(page.getByTestId("fluid-number-input")).toBeVisible();
  const system = await systemColors(page);
  const icon = ".bx--text-input__readonly-icon";
  const stepper = ".bx--number__control-btn svg";
  const cases: [string, string, SystemColor][] = [
    ["text-input", icon, "CanvasText"],
    ["password-input", icon, "CanvasText"],
    ["number-input-no-steppers", icon, "CanvasText"],
    ["fluid-text-input", icon, "CanvasText"],
    ["number-input", stepper, "GrayText"],
    ["fluid-number-input", stepper, "GrayText"],
    ["number-input-editable", stepper, "ButtonText"],
  ];
  const fills = await Promise.all(
    cases.map(([id, selector]) =>
      page
        .getByTestId(id)
        .locator(selector)
        .first()
        .evaluate((el) => getComputedStyle(el).fill),
    ),
  );
  cases.forEach(([id, , color], i) => {
    expect.soft(fills[i], id).toBe(system[color]);
  });
});

// A theme color for a disabled icon is dark and translucent, so an icon that
// kept it was lost on a dark `Canvas`.
test("forced colors: disabled icons read GrayText", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/disabled-icons.html");
  await expect(page.getByRole("menuitem", { name: "Approve" })).toBeVisible();
  const system = await systemColors(page);
  const wrong = await page.evaluate((gray) => {
    const icons = document.querySelectorAll(
      ":is(:disabled, [aria-disabled=true], .bx--multi-select--readonly, .bx--people-picker, .bx--file-download-item, .bx--overflow-menu-options) svg",
    );
    return [...icons]
      .filter((icon) => icon.checkVisibility())
      .map((icon) => icon.querySelector("path") ?? icon)
      .filter((shape) => getComputedStyle(shape).fill !== gray)
      .map((shape) => shape.closest("svg")?.parentElement?.outerHTML);
  }, system.GrayText);
  expect(wrong).toEqual([]);
});

// The same for an enabled one.
const iconPages: [string, (page: Page) => Promise<unknown>][] = [
  ["fields", (page) => page.goto("/disabled-fields.html")],
  ["FileField", (page) => page.goto("/file-field.html")],
  ["TimePicker", (page) => page.goto("/time-picker-parse.html")],
  ["DatePicker", (page) => page.goto("/date-picker-day-line.html")],
];
for (const [name, open] of iconPages) {
  test(`forced colors: no icon keeps the theme's color, ${name}`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await open(page);
    await expect(page.locator("svg").first()).toBeAttached();
    const { drawn, themed } = await page.evaluate(() => {
      const token = getComputedStyle(document.documentElement)
        .getPropertyValue("--cds-icon-primary")
        .trim();
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = `forced-color-adjust: none; color: ${token}`;
      const { color } = getComputedStyle(probe);
      probe.remove();
      const icons = [...document.querySelectorAll("svg")];
      return {
        drawn: icons.length,
        themed: icons
          .filter((icon) => getComputedStyle(icon).fill === color)
          .map((icon) => icon.parentElement?.outerHTML),
      };
    });
    expect(drawn).toBeGreaterThan(0);
    expect(themed).toEqual([]);
  });
}

test("prefers-contrast: more dots the focus outline", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  // A fresh document: the shared host page remounts fixtures in place, and
  // Firefox keeps a live page's styles computed without a media query
  // switched by emulation, though matchMedia reports it.
  await page.goto("about:blank");
  await page.goto("/forced-colors.html");
  await page.focus(".bx--toggle-button--pressed");
  expect((await style(page, ".bx--toggle-button--pressed")).outline).toBe(
    "dotted 2px",
  );
});

// A theme fill on the item's icon outranks the base sheet's `ButtonText`, so
// on a dark `Canvas` it kept the dark token color.
test("forced colors: a ProfileMenuItem icon reads ButtonText", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/profile-menu.html");
  await expect(page.locator(".bx--profile-menu__item svg")).toBeVisible();
  const system = await systemColors(page);
  expect((await style(page, ".bx--profile-menu__item svg")).fill).toBe(
    system.ButtonText,
  );
});

// The header's frame used to clip its `lg` avatar, and with it the edge that
// forced colors draw.
test("forced colors: the ProfileMenuHeader avatar keeps its circle", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/profile-menu.html");
  const avatar = ".bx--profile-menu__header .bx--user-avatar";
  await expect(page.locator(avatar).first()).toBeVisible();
  const system = await systemColors(page);
  expect(await style(page, avatar)).toMatchObject({
    outline: "solid 1px",
    outlineColor: system.CanvasText,
  });
  expect(await page.locator(avatar).first().boundingBox()).toMatchObject({
    width: 40,
    height: 40,
  });
});

// A picked week reads like a range: its first and last days are boxed and
// the days between read Highlight, not seven boxes with plain text inside.
test("forced colors: a picked week boxes only its ends", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/date-picker-calendar-states.html");
  const week = '[data-testid="week"] .bx--date-picker__day--week';
  await expect(page.locator(week).first()).toBeVisible();
  const system = await systemColors(page);
  expect(await style(page, `${week}:first-child`)).toMatchObject({
    color: system.Highlight,
    outline: "dotted 1px",
  });
  const middle = await style(page, `${week}:nth-child(4)`);
  expect(middle.color).toBe(system.Highlight);
  expect(middle.outline).toMatch(/^none /);
});

// Forced colors drop the fills and the grays that tell a calendar's states.
test("forced colors: a calendar tells its states apart", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/date-picker-calendar-states.html");
  const day = '[data-testid="single"] .bx--date-picker__day';
  const cell = '[data-testid="year"] .bx--date-picker__grid-cell';
  await expect(page.locator(cell).first()).toBeVisible();
  const system = await systemColors(page);
  for (const disabled of [`${day}--disabled`, `${cell}--disabled`]) {
    const { color } = await style(page, disabled);
    expect.soft(color, disabled).toBe(system.GrayText);
  }
  expect(await style(page, `${cell}--selected`)).toMatchObject({
    color: system.Highlight,
    outline: "dotted 1px",
  });
  const mark = async (selector: string) =>
    (await style(page, selector, "::before")).background;
  expect(await mark(`${day}--described`)).toBe(system.CanvasText);
  const selected = ".bx--date-picker__day--selected";
  expect(await mark(`${day}--described${selected}`)).toBe(system.Highlight);

  await page.goto("/date-picker-day-line.html");
  const warning = page.locator(".bx--date-picker__day--note-warning >> nth=0");
  await expect(warning).toBeVisible();
  const note = `.bx--date-picker__day--note${selected}`;
  expect(await mark(note)).toBe(system.Highlight);
  await warning.click();
  const picked = `.bx--date-picker__day--note-warning${selected}`;
  await expect(page.locator(picked)).toBeVisible();
  expect(await mark(picked)).toBe(system.Highlight);
});

// Forced colors drop the fill of the chosen time.
test("forced colors: a time slot picker shows the chosen time", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/time-slot-picker.html?picked");
  const chosen = '[role="radio"][aria-checked="true"]';
  await expect(page.locator(chosen)).toBeVisible();
  const system = await systemColors(page);
  expect(await style(page, chosen)).toMatchObject({
    background: system.Highlight,
    color: system.HighlightText,
  });
});

// A CountryPicker code box fills with the menu's surface on a selected or
// hovered row. Forced colors repaint it like any text, also on the
// `Highlight` row, which opts out of forcing.
test("forced colors: a flag's code box reads CanvasText on Canvas in every row", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/country-picker.html");
  const system = await systemColors(page);
  const field = page.getByRole("combobox", { name: "Badge", exact: true });
  await field.click();
  const box = {
    background: system.Canvas,
    color: system.CanvasText,
    outlineColor: system.CanvasText,
  };
  const selected = ".bx--list-box__menu-item--active .bx--flag--badge";
  await page.locator(selected).hover();
  expect
    .soft(await style(page, selected), "selected, hovered")
    .toMatchObject(box);

  const highlighted = ".bx--list-box__menu-item--highlighted .bx--flag--badge";
  await expect(async () => {
    await field.press("ArrowDown");
    await expect(page.locator(highlighted)).toBeVisible({ timeout: 500 });
  }).toPass();
  expect.soft(await style(page, highlighted), "highlighted").toMatchObject(box);
});

// A CodeSnippet with a preview draws its frame with a border, which forced
// colors keep. Carbon's transparent outline on the snippet would draw a
// second line beside it, so the frame drops it.
test("forced colors: a CodeSnippet preview keeps one edge and its divider", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/code-snippet-preview.html");
  const system = await systemColors(page);
  const frame = "[data-testid=snippet-actions]";
  expect.soft(await style(page, frame), "frame").toMatchObject({
    borderColor: system.CanvasText,
    outline: expect.stringMatching(/^none /),
  });
  const lines = await page
    .locator(
      `${frame} .bx--snippet__preview, ${frame} .bx--snippet__preview-bar`,
    )
    .evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).borderBottomColor),
    );
  expect(lines).toEqual([system.CanvasText, system.CanvasText]);
});

// The current page is a bar in the SideNav and a line in the HeaderNav. Forced
// colors paint one as the page and the other as any link's edge.
test("forced colors: the UI Shell marks the current page", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/uishell-variants.html");
  const system = await systemColors(page);
  const link = ".bx--side-nav__link[aria-current=page]";
  await expect(page.locator(link).first()).toBeVisible();
  expect
    .soft((await style(page, link, "::before")).background, "side nav")
    .toBe(system.Highlight);
  const line = await page
    .locator(".bx--header__nav .bx--header__menu-item[aria-current=page]")
    .first()
    .evaluate((el) => getComputedStyle(el, "::after").borderBottomColor);
  expect(line, "header").toBe(system.Highlight);
});

test("forced colors: only the focused side nav row has a ring", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/uishell-variants.html");
  const rows = page.locator(
    ".bx--side-nav :is(.bx--side-nav__link, .bx--side-nav__submenu, .bx--header__menu-item)",
  );
  const rings = () =>
    rows.evaluateAll((els) =>
      els.flatMap((el) => {
        const { outlineStyle, outlineWidth } = getComputedStyle(el);
        return outlineStyle === "none"
          ? []
          : [`${el.textContent?.trim()} ${outlineWidth}`];
      }),
    );
  expect(await rows.count()).toBeGreaterThan(4);
  expect(await rings()).toEqual([]);
  for (const row of [".bx--side-nav__link", ".bx--side-nav__submenu"]) {
    const first = page.locator(row).first();
    await first.focus();
    expect(await rings(), row).toEqual([
      `${(await first.textContent())?.trim()} 2px`,
    ]);
  }
});

// Forced colors paint the transparent outline that a control keeps at rest.
// At 2px it looked like the focus ring, but for the color.
test("forced colors: a control at rest has no focus ring", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  const outlines = async (control: string) => {
    const rest = await style(page, control);
    await page.focus(control);
    return [
      rest.outline.replace(/^none.*/, "none"),
      (await style(page, control)).outline,
    ];
  };
  const button = ["none", "solid 2px"];
  const tile = ["solid 1px", "solid 2px"];

  await page.goto("/password-input.html");
  const toggle = ".bx--text-input--password__visibility__toggle";
  expect.soft(await outlines(toggle), toggle).toEqual(button);

  await page.goto("/password-input-sizes.html");
  const plain = `[data-testid="hide-tooltip"] ${toggle}`;
  expect.soft(await outlines(plain), plain).toEqual(button);

  await page.goto("/copy-input.html");
  for (const control of [
    ".bx--copy-input__reveal-toggle",
    ".bx--copy-input__field-wrapper .bx--copy-btn",
  ])
    expect.soft(await outlines(control), control).toEqual(button);

  await page.goto("/toast-notification.html");
  const toast = ".bx--toast-notification__close-button";
  expect.soft(await outlines(toast), toast).toEqual(button);

  await page.goto("/inline-notification.html");
  const inline = ".bx--inline-notification__close-button";
  expect.soft(await outlines(inline), inline).toEqual(button);

  await page.goto("/file-uploader-drop-container.html");
  const drop = ".bx--file-browse-btn";
  expect.soft(await outlines(drop), drop).toEqual(button);

  await page.goto("/clickable-tile.html");
  const link = ".bx--tile--clickable";
  expect.soft(await outlines(link), link).toEqual(tile);

  await page.goto("/expandable-tile.html");
  const expandable = "button.bx--tile--expandable";
  expect.soft(await outlines(expandable), expandable).toEqual(tile);
});

// A SelectionBar is DataTable's batch action bar outside a table. Forced
// colors drop its brand fill, so it keeps an edge, and the action icons,
// which batch actions fill with the on-color token, follow their text.
test("forced colors: a SelectionBar keeps an edge and its action icons", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/selection-bar.html");
  const system = await systemColors(page);
  const row = "[data-testid=bar] .bx--selection-bar__bar";
  expect.soft(await style(page, row), "bar").toMatchObject({
    outline: "solid 1px",
    outlineColor: system.CanvasText,
  });
  expect(
    (await style(page, "[data-testid=bar] .bx--action-list .bx--btn__icon"))
      .fill,
  ).toBe(system.ButtonText);
});

// The number says what a heat color does, so the color goes. A warning is
// the page's own mark, so it keeps its icon and gets an outline. A selected
// row opts out of forcing, which would bring its cells' own colors back.
test("forced colors: heat cells drop their fill and a warning gets an outline", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/heat-cell.html");
  const system = await systemColors(page);
  const cell = (scale: string, row: string) =>
    page
      .locator(`[data-testid=${scale}] tbody tr${row} .bx--heat-cell--filled`)
      .last()
      .evaluate((el) => {
        const { color, outlineStyle } = getComputedStyle(el);
        const { boxShadow } = getComputedStyle(el.closest("td") as Element);
        return { color, outlineStyle, boxShadow };
      });
  const selected = ".bx--data-table--selected";
  expect.soft(await cell("blue", selected), "selected").toEqual({
    color: system.HighlightText,
    outlineStyle: "none",
    boxShadow: "none",
  });
  expect.soft(await cell("warning", ":first-child"), "warning").toEqual({
    color: system.CanvasText,
    outlineStyle: "solid",
    boxShadow: "none",
  });
});

// A toolbar's overflow popover draws its edge as an outline, which forced
// colors keep where they drop its shadow and fill.
test("forced colors: a toolbar's overflow popover keeps an edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/toolbar-overflow.html");
  const system = await systemColors(page);
  await page
    .getByTestId("table-frame")
    .getByRole("button", { name: "More", exact: true })
    .click();
  const panel = "[data-testid=table-frame] .bx--toolbar-content__panel";
  expect(await style(page, panel)).toMatchObject({
    outline: "solid 1px",
    outlineColor: system.CanvasText,
  });
  await parity(page.locator(panel)).toHold("ring");
});

// Chromium grays a native control's own text and border. Labels, helper
// text, list boxes and drawn controls need a rule, and one that loses the
// cascade fails with no error, so this reads every visible part.
test("every part of a disabled field reads GrayText", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/disabled-fields.html");
  const { GrayText, Canvas } = await systemColors(page);
  const colors = { gray: GrayText, canvas: Canvas };
  const { fields, enabledLooking } = await page
    .getByTestId("disabled")
    .evaluate((column, { gray, canvas }) => {
      const found: string[] = [];
      const visible = (el: Element) => {
        const { width, height } = el.getBoundingClientRect();
        const { visibility } = getComputedStyle(el);
        return width > 1 && height > 1 && visibility === "visible";
      };
      // An outline or border that shows, in any color but gray.
      const lines = (s: CSSStyleDeclaration) => {
        const parts: string[] = [];
        if (
          s.outlineStyle !== "none" &&
          s.outlineWidth !== "0px" &&
          s.outlineColor !== gray
        )
          parts.push("outline");
        if (
          s.borderBottomStyle !== "none" &&
          s.borderBottomWidth !== "0px" &&
          s.borderBottomColor !== gray &&
          s.borderBottomColor !== canvas
        )
          parts.push("border");
        return parts;
      };
      const fields = [...column.querySelectorAll<HTMLElement>("[data-field]")];
      for (const field of fields) {
        for (const el of field.querySelectorAll("*")) {
          if (!visible(el)) continue;
          const s = getComputedStyle(el);
          const parts = lines(s);
          const hasText =
            el.matches("input, textarea, select") ||
            [...el.childNodes].some(
              (node) =>
                node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
            );
          if (hasText && s.color !== gray) parts.push("text");
          if (el.localName === "svg") {
            const drawn = el.querySelector("path") ?? el;
            const { fill, stroke } = getComputedStyle(drawn);
            if ((fill === "none" ? stroke : fill) !== gray) parts.push("icon");
          }
          for (const pseudo of ["::before", "::after"]) {
            const ps = getComputedStyle(el, pseudo);
            if (ps.content !== "none" && ps.content !== "normal")
              parts.push(...lines(ps).map((part) => `${pseudo} ${part}`));
          }
          for (const part of parts)
            found.push(
              `${field.dataset.field}: ${el.localName}.${el.getAttribute("class")} ${part}`,
            );
        }
      }
      return { fields: fields.length, enabledLooking: found };
    }, colors);
  expect(fields).toBe(35);
  expect(enabledLooking).toEqual([]);
});

// With only the line below, a field reads as text with an underline.
for (const name of [
  "TextInput",
  "TextArea",
  "TextArea fluid",
  "MultiSelect",
  "MultiSelect filterable",
  "TagInput",
  "PeoplePicker",
]) {
  test(`${name} has an edge all around`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/disabled-fields.html");
    const { CanvasText, GrayText } = await systemColors(page);
    const edges = await page
      .locator(`[data-field="${name}"]`)
      .evaluateAll((fields) =>
        fields.map((field) => {
          const { width } = field.getBoundingClientRect();
          const colors: string[] = [];
          for (const el of field.querySelectorAll("*")) {
            if (el.getBoundingClientRect().width !== width) continue;
            for (const pseudo of [undefined, "::after"]) {
              const s = getComputedStyle(el, pseudo);
              if (s.content !== "none" && s.outlineStyle === "solid")
                colors.push(s.outlineColor);
            }
          }
          return colors;
        }),
      );
    expect(edges).toEqual([[CanvasText], [GrayText]]);
  });
}

test("the FullPageError illustration takes the system colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/full-page-error.html");
  const { Canvas, CanvasText } = await systemColors(page);
  const paths = await page
    .locator(".bx--full-page-error__svg path")
    .evaluateAll((nodes) => [
      ...new Set(
        nodes.map((node) => {
          const { fill, stroke } = getComputedStyle(node);
          return `${fill} ${stroke}`;
        }),
      ),
    ]);
  expect(paths).toEqual([`${Canvas} ${CanvasText}`]);
});

// These lines are 1px backgrounds, which forced colors repaint as Canvas.
test("forced colors: dividers between items keep their lines", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1280, height: 720 });
  const menu = async () => {
    await page.goto("/menu-button.html");
    await page.getByRole("button", { name: "Actions" }).click();
  };
  const profile = () => page.goto("/profile-menu.html");
  const shell = () => page.goto("/uishell-variants.html");
  const list = () => page.goto("/contained-list.html");
  const lines = [
    [menu, ".bx--menu-divider"],
    [profile, ".bx--profile-menu__divider"],
    [shell, ".bx--side-nav__divider"],
    [shell, ".bx--side-nav__header-divider", "::after"],
    [shell, ".bx--switcher__item--divider"],
    [list, ".bx--contained-list-item", "::before"],
  ] as const;
  for (const [open, line, pseudo] of lines) {
    await open();
    await expect(page.locator(line).first()).toBeAttached();
    const system = await systemColors(page);
    expect
      .soft((await style(page, line, pseudo)).background, line)
      .toBe(system.CanvasText);
  }
});

test("forced colors: two pressed neighbors keep a line between them", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/toggle-button-group.html");
  await page.getByRole("button", { name: "Italic" }).click();
  const { HighlightText } = await systemColors(page);
  const second = ".bx--toggle-button--pressed + .bx--toggle-button--pressed";
  await expect(page.locator(second)).toBeAttached();
  expect((await style(page, second, "::before")).background).toBe(
    HighlightText,
  );
});

test("forced colors: the lines beside a list box's buttons show", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/ai-label-list-box.html");
  const clear = ".bx--list-box__selection";
  const invalid = `[data-testid="combobox-invalid"] ${clear}`;
  await expect(page.locator(invalid)).toBeAttached();
  const { CanvasText, GrayText } = await systemColors(page);
  const line = async (selector: string, pseudo: string) =>
    (await style(page, selector, pseudo)).background;
  expect.soft(await line(invalid, "::before")).toBe(CanvasText);
  expect.soft(await line(invalid, "::after")).toBe(CanvasText);
  expect
    .soft(await line(".bx--list-box__inner-wrapper--decorator", "::after"))
    .toBe(CanvasText);

  await page.goto("/disabled-fields.html");
  const disabled = `.bx--list-box--disabled ${clear}`;
  await expect(page.locator(disabled).first()).toBeAttached();
  expect(await line(disabled, "::after")).toBe(GrayText);
});

test("forced colors: a skeleton keeps an edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({
    forcedColors: "active",
    reducedMotion: "no-preference",
  });
  await page.goto("/skeleton-swap.html");
  await expect(page.locator("[data-part=skeleton]").last()).toBeAttached();
  const { CanvasText } = await systemColors(page);
  const edges = await page.evaluate(() =>
    [...document.querySelectorAll("[data-part=skeleton] *")]
      .filter(
        (el) => getComputedStyle(el, "::before").animationName === "skeleton",
      )
      .map((el) => {
        const { outlineStyle, outlineWidth, outlineColor } =
          getComputedStyle(el);
        const shimmer = getComputedStyle(el, "::before").display;
        return `${el.className}: ${outlineStyle} ${outlineWidth} ${outlineColor}, ${shimmer}`;
      }),
  );
  expect(edges.length).toBeGreaterThan(50);
  expect(
    edges.filter((edge) => !edge.endsWith(`: solid 1px ${CanvasText}, none`)),
  ).toEqual([]);
});

test("fluid number input: a divider, not a box, sets the steppers apart", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/forced-colors.html");
  const group = "[data-testid=fluid-fields] .bx--number-input--fluid";
  const stepper = `${group} .bx--number__control-btn.up-icon`;
  await expect(page.locator(stepper)).toBeVisible();
  const colors = await systemColors(page);
  const divider = `${group} .up-icon + .bx--number__rule-divider`;
  expect((await style(page, divider)).borderColor).toBe(colors.CanvasText);

  expect((await style(page, stepper)).outline).toMatch(/^none/);
  await page.locator(stepper).focus();
  expect((await style(page, stepper)).outline).toMatch(/^solid/);
});

test("due line: the lines and blocks keep a system color", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/due-line.html");
  const row = (id: string, part: string) =>
    `[data-testid=${id}] .bx--due-line__${part}`;
  await expect(page.locator(row("ahead", "now")).first()).toBeAttached();
  const { CanvasText, Highlight } = await systemColors(page);

  expect((await style(page, row("ahead", "now"))).background).toBe(CanvasText);
  expect((await style(page, row("ahead", "waited"))).background).toBe(
    CanvasText,
  );
  expect((await style(page, row("ahead", "left"), "::before")).background).toBe(
    Highlight,
  );
  for (const id of ["soon", "overdue", "urgent"]) {
    expect((await style(page, row(id, "left"))).background).toBe(Highlight);
  }
});

test("step grid: squares, lines and boxes keep a system color", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/step-grid.html");
  const part = (name: string) => `[data-testid=groups] .bx--step-grid__${name}`;
  await expect(page.locator(part("box"))).toBeVisible();
  const { CanvasText, Highlight } = await systemColors(page);

  expect((await style(page, part("square--done"))).background).toBe(CanvasText);
  expect(
    (await style(page, part("square--partial"), "::before")).background,
  ).toBe(Highlight);
  expect((await style(page, part("line"))).background).toBe(CanvasText);
  expect((await style(page, part("line--selected"))).background).toBe(
    Highlight,
  );
  expect((await style(page, part("box"))).outlineColor).toBe(Highlight);
});

for (const [open, selected] of [
  [
    (page: Page) => page.goto("/viz-shares.html"),
    ".bx--viz-rank-bars__row--selected",
  ],
  [
    (page: Page) => page.goto("/viz-funnels.html"),
    ".bx--viz-funnel-bars__row--selected",
  ],
  [
    (page: Page) => page.goto("/viz-funnels.html"),
    ".bx--viz-funnel-compare__cell--selected .bx--viz-funnel-compare__button",
  ],
  [
    (page: Page) => page.goto("/viz-spans.html"),
    ".bx--viz-spans__row--selected",
  ],
] as const) {
  test(`forced colors: a chart's selected row stands out (${selected})`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await open(page);
    const system = await systemColors(page);
    const row = page.locator(selected).first();
    await expect(row).toHaveCSS("background-color", system.Highlight);
    const texts = await row
      .locator("bdi, td, span")
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => node.textContent?.trim())
          .map((node) => getComputedStyle(node).color),
      );
    expect(new Set(texts)).toEqual(
      new Set(texts.length > 0 ? [system.HighlightText] : []),
    );
  });
}

// A side nav peeked by focus mode slides over the content, and forced colors
// drop its fill, so it keeps an edge from the first frame it shows.
test("forced colors: a peeked focus mode side nav keeps an edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/ui-shell-focus-mode.html?on");
  const system = await systemColors(page);
  await page.getByRole("button", { name: "Focus mode", exact: true }).focus();
  const firstFrame = await page.evaluate(
    () =>
      new Promise<{ peek: boolean; width: string; color: string }>(
        (resolve) => {
          requestAnimationFrame(() => {
            const nav = document.querySelector("nav.bx--side-nav");
            if (!nav) throw new Error("no side nav");
            const style = getComputedStyle(nav);
            resolve({
              peek: nav.classList.contains("bx--side-nav--peek"),
              width: style.borderInlineEndWidth,
              color: style.borderInlineEndColor,
            });
          });
        },
      ),
  );
  expect(firstFrame).toEqual({
    peek: true,
    width: "1px",
    color: system.CanvasText,
  });
});

// CidrInput draws TextInput's field. Forced colors paint a valid and an
// invalid field the same, so the status icon, which keeps its own fill, and
// the message carry the error, and the field keeps its edge. A focused
// field shows one ring.
test("forced colors: a CidrInput error keeps its icon, message and edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/cidr-input.html");
  const system = await systemColors(page);
  const row = "[data-testid=cidr-row-md]";
  const icon = await style(page, `${row} .bx--text-input__invalid-icon`);
  expect.soft(icon.fill).not.toBe(system.Canvas);
  expect.soft(icon.fill).not.toBe("none");
  expect
    .soft(await style(page, `${row} .bx--form-requirement`))
    .toMatchObject({ color: system.CanvasText });
  const edges = await page
    .locator(`${row} .bx--cidr-input input`)
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const s = getComputedStyle(node);
        return `${s.borderBottomStyle} ${s.borderBottomWidth}`;
      }),
    );
  expect.soft(edges).toEqual(["solid 1px", "solid 1px"]);

  await page.locator(`${row} .bx--text-input--invalid`).focus();
  await parity(page.locator(row)).toHold("ring");
});

// The global rule that paints icons `ButtonText` hits the `svg` itself, so an
// icon on a selected fill needs its color set. In the light scheme it was
// black on the dark fill.
test("forced colors: an icon on a selected fill takes the label's color", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/forced-colors-icons.html");
  const system = await systemColors(page);
  for (const part of [
    ".bx--tag--selectable-selected",
    ".bx--content-switcher--selected",
    ".bx--contained-list-item--selected .bx--contained-list-item__content",
    ".bx--tree-node--selected .bx--tree-node__label",
  ]) {
    await expect
      .poll(() => style(page, part), { message: part })
      .toMatchObject({
        background: system.Highlight,
        color: system.HighlightText,
      });
    expect
      .soft((await style(page, `${part} svg`)).fill, part)
      .toBe(system.HighlightText);
  }
  const indicator = await style(
    page,
    ".bx--tree-node--selected .bx--icon-indicator",
  );
  expect.soft(indicator.color).toBe(system.HighlightText);

  // The action is beside the fill, on a surface of its own.
  const action = ".bx--contained-list-item__action .bx--btn";
  expect.soft((await style(page, action)).background).toBe(system.Canvas);
  expect
    .soft((await style(page, `${action} svg`)).fill)
    .toBe(system.ButtonText);
});

test("forced colors: a tree row shows the whole edge of a Tag in it", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/forced-colors-icons.html");
  const cut = await page.evaluate(() => {
    const tag = document.querySelector(".bx--tree .bx--tag");
    const label = tag?.closest(".bx--tree-node__label__text");
    if (!tag || !label) throw new Error("no tag in a label");
    const { outlineWidth, outlineOffset } = getComputedStyle(tag);
    const edge = Number.parseFloat(outlineWidth);
    const outside = edge + Number.parseFloat(outlineOffset);
    const inner = tag.getBoundingClientRect();
    const outer = label.getBoundingClientRect();
    return {
      edge,
      top: Math.max(0, outer.top - inner.top + outside),
      bottom: Math.max(0, inner.bottom + outside - outer.bottom),
    };
  });
  expect(cut).toEqual({ edge: 1, top: 0, bottom: 0 });
});

test("forced colors: an OperationalTag has one edge, and a ring on focus", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/forced-colors-icons.html");
  const tag = ".bx--tag--operational";
  await expect(page.locator(tag)).toBeVisible();
  expect((await style(page, tag)).outline).toMatch(/^none /);
  await page.locator(tag).focus();
  expect((await style(page, tag)).outline).toBe("solid 2px");
});

// Forced colors drop the fill of the place under a dragged card.
test("forced colors: a board marks the place a card would take", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/board.html");
  const handle = page.getByRole("button", { name: "Move Banque du Vercors" });
  const from = await handle.boundingBox();
  const to = await page.locator(".bx--board__place").last().boundingBox();
  if (!from || !to) throw new Error("no box");
  await page.mouse.move(from.x + 16, from.y + 16);
  await page.mouse.down();
  await page.mouse.move(to.x + 16, to.y + 16);
  const system = await systemColors(page);
  const target = ".bx--board__place--target";
  await expect(page.locator(target)).toBeVisible();
  expect(await style(page, target)).toMatchObject({
    borderColor: system.Highlight,
  });
  expect(
    await style(page, ".bx--board__column--refused .bx--board__card"),
  ).toMatchObject({ borderColor: system.GrayText });
  await page.mouse.up();
});

test("forced colors: a dashboard draws the line where a tile goes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/dashboard-grid.html");
  const handle = page.getByRole("button", { name: "Change Liquidity" });
  const from = await handle.boundingBox();
  if (!from) throw new Error("no box");
  await page.mouse.move(from.x + 16, from.y + 16);
  await page.mouse.down();
  await page.mouse.move(40, 40);
  const system = await systemColors(page);
  const line = ".bx--dashboard-grid__line";
  await expect(page.locator(line)).toBeVisible();
  expect(await style(page, line)).toMatchObject({
    background: system.Highlight,
  });
  await page.mouse.up();
});

test("forced colors: a month calendar outlines its bars", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/month-calendar.html");
  const bar = ".bx--month-calendar--red.bx--month-calendar__item--bar";
  await expect(page.locator(bar)).toBeVisible();
  const system = await systemColors(page);
  expect(await style(page, bar)).toMatchObject({
    borderColor: system.CanvasText,
  });
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page.locator(".bx--month-calendar__below")).toBeVisible();
  expect(await style(page, bar)).toMatchObject({
    background: system.CanvasText,
  });
});

test("forced colors: a presence cursor has a filled arrow and an edge on its label", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/presence-cursor.html");
  const system = await systemColors(page);
  const arrow = page
    .getByTestId("person")
    .locator(".bx--presence-cursor__arrow");
  await expect(arrow).toHaveCSS("fill", system.Highlight);
  expect(
    await style(page, '[data-testid="person"] .bx--presence-cursor__label'),
  ).toMatchObject({ borderColor: system.CanvasText });
});
