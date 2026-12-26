import { contrastRatio, pixels } from "plautus";
import { expect, test } from "./helpers/host";
import { kbdColors } from "./helpers/kbd";

test.describe("Button", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/button.html");
  });

  test("renders with text", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Primary" })).toBeVisible();
  });

  test("can be located and clicked by data-testid", async ({ page }) => {
    const button = page.getByTestId("button-primary");
    await expect(button).toBeVisible();
    await button.click();
    await expect(page.getByTestId("click-count")).toContainText("1");
  });

  test("disabled button cannot be clicked", async ({ page }) => {
    const button = page.getByRole("button", { name: "Disabled" });
    await expect(button).toBeDisabled();
  });

  test("secondary variant renders", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Secondary" })).toBeVisible();
  });

  // The shortcut's keys need 4.5:1 on the background they stand on (WCAG
  // 1.4.3). An open button is filled on hover, focus or press, which changes
  // both colors. Carbon's own label is below 4.5:1 in a pressed ghost button
  // of g80 and g90; there the keys have at least the label's contrast.
  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    test(`shortcut keys are readable on every kind and state (${theme})`, async ({
      page,
    }) => {
      await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
      }, theme);
      const buttons = page.locator(
        "[data-testid=shortcut-kinds] [data-kind]:not([data-kind=disabled])",
      );
      await expect(buttons).toHaveCount(7);
      for (const button of await buttons.all()) {
        const kind = await button.getAttribute("data-kind");
        const check = async (state: string) => {
          const { fill, surface, text, label } = await kbdColors(button);
          const name = `${kind} ${state}`;
          expect.soft(surface, `${name} background`).not.toBe(fill);
          expect
            .soft(contrastRatio(text, surface), `${name} contrast`)
            .toBeGreaterThanOrEqual(Math.min(4.5, contrastRatio(label, fill)));
        };
        await page.mouse.move(0, 0);
        await check("at rest");
        await button.hover();
        await check("on hover");
        await page.mouse.down();
        await check("pressed");
        await page.mouse.move(0, 0);
        await page.mouse.up();
        await button.focus();
        await check("on focus");
        await button.blur();
      }
    });
  }

  // The keys are one box, so a single letter doesn't float at the end.
  test("shortcut keys share one background, which adds no height", async ({
    page,
  }) => {
    const button = page.locator(
      "[data-testid=shortcut-kinds] [data-kind=primary]",
    );
    const box = await button
      .locator(".bx--kbd__platform--other")
      .evaluate((keys) => {
        const { height, width } = keys.getBoundingClientRect();
        const inner = keys.lastElementChild?.getBoundingClientRect();
        return { height, wider: width > (inner?.width ?? 0) };
      });
    expect(box).toEqual({ height: 20, wider: true });
    expect((await button.boundingBox())?.height).toBe(48);
  });

  test("disabled shortcut keys have the disabled label's color", async ({
    page,
  }) => {
    const button = page.locator(
      "[data-testid=shortcut-kinds] [data-kind=disabled]",
    );
    const color = (el: Element) => getComputedStyle(el).color;
    expect(
      await button.locator(".bx--kbd__platform--other").evaluate(color),
    ).toBe(await button.evaluate(color));
  });

  // The tooltip is inverse: dark in light themes, light in dark ones. Its
  // key is a cap a step off that surface, in its text color, and as tall
  // as its line, so the tooltip keeps its 24px height.
  test("draws a tooltip's shortcut key as a cap on its surface", async ({
    page,
  }) => {
    await page.getByTestId("shortcut-tooltip").hover();
    for (const theme of ["white", "g100"]) {
      const row = await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
        const tooltip = document.querySelector<HTMLElement>(
          "[data-testid=shortcut-tooltip] .bx--assistive-text",
        );
        const key = tooltip?.querySelector(".bx--kbd__key");
        if (!tooltip || !key) throw new Error("no tooltip key");
        const probe = document.createElement("div");
        probe.style.backgroundColor = "var(--cds-background-inverse-hover)";
        document.body.append(probe);
        const step = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const tip = getComputedStyle(tooltip);
        const cap = getComputedStyle(key);
        return {
          step,
          surface: tip.backgroundColor,
          text: tip.color,
          key: cap.backgroundColor,
          keyColor: cap.color,
          keyHeight: key.getBoundingClientRect().height,
          lineHeight: Number.parseFloat(tip.lineHeight),
        };
      }, theme);

      expect.soft(row.key, `${theme} key background`).toBe(row.step);
      expect.soft(row.key, `${theme} key on surface`).not.toBe(row.surface);
      expect.soft(row.keyColor, `${theme} key color`).toBe(row.text);
      expect
        .soft(contrastRatio(row.keyColor, row.key), `${theme} key contrast`)
        .toBeGreaterThanOrEqual(4.5);
      expect.soft(row.keyHeight, `${theme} key height`).toBeGreaterThan(0);
      expect
        .soft(row.keyHeight, `${theme} key height`)
        .toBeLessThanOrEqual(Math.ceil(row.lineHeight));
    }
  });
});

// A disabled ghost button draws its icon in `$icon-disabled` and its text
// in `$text-disabled`, with or without a label. Carbon v11 uses
// `$icon-on-color-disabled` for the icon-only one; this library does not.
test("styles an icon in the icon slot without its class", async ({ page }) => {
  await page.goto("/button-icon-kinds.html");
  await page.evaluate(() => document.fonts.ready);
  // Each icon's place in its button, its size and its fill.
  const icons = (testId: string) =>
    page.getByTestId(testId).evaluate((root) =>
      [...root.querySelectorAll("button svg")].map((svg) => {
        const button = svg.closest("button");
        if (!button) throw new Error("no button");
        const box = svg.getBoundingClientRect();
        const outer = button.getBoundingClientRect();
        return {
          x: Math.round(box.x - outer.x),
          y: Math.round(box.y - outer.y),
          width: Math.round(box.width),
          height: Math.round(box.height),
          fill: getComputedStyle(svg).fill,
        };
      }),
    );
  for (const kind of [
    "primary",
    "secondary",
    "tertiary",
    "ghost",
    "danger",
    "danger-tertiary",
    "danger-ghost",
    "expressive",
  ]) {
    const expected = await icons(`kind-${kind}`);
    expect(expected.length).toBeGreaterThan(0);
    expect.soft(await icons(`slot-kind-${kind}`), kind).toEqual(expected);
  }
});

test("disabled ghost buttons share one gray with or without a label", async ({
  page,
}) => {
  await page.goto("/button-icon-kinds.html");
  for (const theme of ["white", "g100"]) {
    const read = await page.evaluate((theme) => {
      document.documentElement.setAttribute("theme", theme);
      const token = (name: string) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${name})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      const fill = (button?: Element | null) => {
        const icon = button?.querySelector(".bx--btn__icon");
        return icon ? getComputedStyle(icon).fill : "";
      };
      return {
        textDisabled: token("--cds-text-disabled"),
        iconDisabled: token("--cds-icon-disabled"),
        kinds: ["ghost", "danger-ghost"].map((kind) => {
          const scope = document.querySelector(`[data-testid=kind-${kind}]`);
          const text = scope?.querySelector(
            ".bx--btn:disabled:not(.bx--btn--icon-only)",
          );
          const iconOnly = scope?.querySelector(".bx--btn--icon-only:disabled");
          return {
            kind,
            text: text ? getComputedStyle(text).color : "",
            textIcon: fill(text),
            iconOnly: fill(iconOnly),
          };
        }),
      };
    }, theme);
    for (const { kind, text, textIcon, iconOnly } of read.kinds) {
      const name = `${theme} ${kind}`;
      expect.soft(text, `${name} text`).toBe(read.textDisabled);
      expect.soft(textIcon, `${name} text icon`).toBe(read.iconDisabled);
      expect.soft(iconOnly, `${name} icon-only icon`).toBe(textIcon);
    }
  }
});

test("icon-only buttons are square at every size", async ({ page }) => {
  await page.goto("/button-icon-sizes.html");
  for (const kind of ["primary", "ghost", "danger-ghost"]) {
    const boxes = await page
      .getByTestId(`icon-only-${kind}`)
      .evaluate((root: HTMLElement) => {
        // A flex row stretches its items to the tallest one.
        root.style.display = "flex";
        return [...root.querySelectorAll("button")].map((button) => {
          const { width, height } = button.getBoundingClientRect();
          return [width, height];
        });
      });
    expect.soft(boxes, kind).toEqual([
      [24, 24],
      [32, 32],
      [40, 40],
      [48, 48],
    ]);
  }
});

test("a ghost button pads both ends alike and centers its icon on the label", async ({
  page,
}) => {
  await page.goto("/button-icon-sizes.html");
  await page.evaluate(() => document.fonts.ready);
  for (const kind of ["ghost", "danger-ghost"]) {
    const rows = await page.getByTestId(`size-${kind}`).evaluate((root) =>
      [
        ...root.querySelectorAll(
          ".bx--btn:not(.bx--btn--expressive, .bx--btn--icon-only)",
        ),
      ].map((button) => {
        const svg = button.querySelector("svg") as SVGElement;
        const range = document.createRange();
        range.setStart(button, 0);
        range.setEndBefore(svg);
        const label = range.getBoundingClientRect();
        const icon = svg.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return {
          ends: Math.abs(label.left - box.left - (box.right - icon.right)),
          centers: Math.abs(
            label.top + label.height / 2 - (icon.top + icon.height / 2),
          ),
        };
      }),
    );
    expect(rows).toHaveLength(5);
    for (const { ends, centers } of rows) {
      expect.soft(ends, `${kind} ends`).toBeLessThanOrEqual(1);
      expect.soft(centers, `${kind} centers`).toBeLessThanOrEqual(1);
    }
  }
});

// `$button-disabled` is translucent in the dark themes, so a fill that runs
// under a border of the same color paints the edge twice.
test("a disabled button has no edge around its fill", async ({ page }) => {
  await page.goto("/button.html");
  await page.evaluate(() =>
    document.documentElement.setAttribute("theme", "g90"),
  );
  // The fill fades between themes.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
  const image = await pixels(page.getByTestId("button-disabled"));
  expect(image.at(0, 20)).toEqual(image.at(4, 20));
});

test("a loading button's spinner shows a full ring", async ({ page }) => {
  await page.goto("/button-states.html");
  // The webfont changes the label's width, which moves the spinner.
  await page.evaluate(() => document.fonts.ready);
  const button = page.getByTestId("loading-primary");
  await expect(button.locator(".bx--btn__loading")).toBeVisible();
  const center = await button.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const spinner = (
      node.querySelector(".bx--btn__loading") as Element
    ).getBoundingClientRect();
    return {
      x: spinner.left + spinner.width / 2 - box.left,
      y: spinner.top + spinner.height / 2 - box.top,
    };
  });
  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    await button.evaluate((node, theme) => {
      document.documentElement.setAttribute("theme", theme);
      // The fill fades between themes and the ring's arcs grow for 10ms.
      // The spin itself never ends.
      return Promise.all(
        node
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      ).then(() => {});
    }, theme);
    const image = await pixels(button);
    const red = (x: number, y: number) =>
      Number(image.at(x, y).match(/\d+/)?.[0]);
    const fill = red(4, 20);
    // The spinner turns, so read points all the way around the ring.
    const steps = Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * 2 * Math.PI;
      const point = red(
        Math.floor(center.x + 6.5 * Math.cos(angle)),
        Math.floor(center.y + 6.5 * Math.sin(angle)),
      );
      return Math.abs(point - fill);
    });
    expect.soft(Math.min(...steps), theme).toBeGreaterThanOrEqual(6);
  }
});

test("the room for the icon grows with the text", async ({ page }) => {
  await page.goto("/button.html");
  const button = page.getByTestId("button-primary");
  await expect(button).toHaveCSS("padding-inline-end", "63px");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expect(button).toHaveCSS("padding-inline-end", "126px");
});
