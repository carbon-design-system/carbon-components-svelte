import { expect, test } from "./helpers/host";

/** The buttons of a bar, from the start: their box less the bar's. */
const boxes = (bar: Element) => {
  const edge = bar.getBoundingClientRect();
  return [...bar.querySelectorAll(".bx--btn:not(.bx--btn--icon-only)")]
    .map((button) => {
      const box = button.getBoundingClientRect();
      return {
        start: Math.round(box.left - edge.left),
        end: Math.round(edge.right - box.right),
        top: Math.round(box.top - edge.top),
        bottom: Math.round(edge.bottom - box.bottom),
        height: Math.round(box.height),
        width: Math.round(edge.width),
        radius: getComputedStyle(button).borderStartStartRadius,
      };
    })
    .sort((a, b) => a.start - b.start || a.top - b.top);
};

test.describe("--ccs-footer-* and --ccs-toolbar-inset tokens", () => {
  for (const [name, bar, count] of [
    ["modal", ".bx--modal-footer", 2],
    ["three", ".bx--modal-footer", 3],
    ["panel", ".bx--side-panel__actions", 2],
    ["condensed", ".bx--side-panel__actions", 2],
    ["tearsheet", ".bx--tearsheet__actions", 3],
    ["narrow", ".bx--tearsheet__actions", 3],
    ["screen", ".bx--interstitial-screen__footer", 2],
  ] as const) {
    test(`give the buttons of a footer room and a height (${name})`, async ({
      page,
    }) => {
      await page.goto(`/bar-tokens.html?open=${name}`);
      const footer = page.locator(bar);
      await expect(footer).toBeVisible();
      const buttons = await footer.evaluate(boxes);

      expect(buttons).toHaveLength(count);
      expect(buttons.at(-1)?.end).toBe(16);
      for (const [index, button] of buttons.entries()) {
        const below = name === "narrow" ? count - 1 - index : 0;
        expect(button).toMatchObject({
          bottom: 16 + below * 48,
          height: 40,
          radius: "6px",
        });
        const next = buttons[index + 1];
        if (next && name !== "narrow") {
          const gap = next.start - (button.width - button.end);
          expect(gap).toBeGreaterThanOrEqual(8);
        }
      }
    });
  }

  test("keep the actions of a set on one row, with its ghost at the start", async ({
    page,
  }) => {
    await page.goto("/bar-tokens.html");
    for (const name of ["double", "triple", "quarters"]) {
      const buttons = await page.getByTestId(name).evaluate(boxes);
      expect(new Set(buttons.map(({ top }) => top))).toEqual(new Set([16]));
      expect(buttons[0].start).toBe(16);
      expect(buttons.at(-1)?.end).toBe(16);
      expect(
        (buttons.at(-1)?.start ?? 0) -
          (buttons.at(-2)?.width ?? 0) +
          (buttons.at(-2)?.end ?? 0),
      ).toBe(8);
    }

    const [ghost] = await page.getByTestId("triple").evaluate(boxes);
    expect(ghost.width - ghost.end - ghost.start).toBeLessThan(100);
  });

  test("give the buttons of a toolbar room at the same toolbar height", async ({
    page,
  }) => {
    await page.goto("/bar-tokens.html");
    for (const [size, toolbar, room] of [
      ["lg", 48, 4],
      ["sm", 32, 4],
      ["xs", 24, 2],
    ] as const) {
      const buttons = await page.getByTestId(`toolbar-${size}`).evaluate(boxes);
      expect(buttons).toHaveLength(2);
      for (const button of buttons) {
        expect(button).toMatchObject({
          top: room,
          bottom: room,
          height: toolbar - 2 * room,
          radius: "6px",
        });
      }
    }
  });

  test("square the buttons of a bar without room", async ({ page }) => {
    await page.goto("/bar-tokens.html");
    await page.locator("html").evaluate((root: HTMLElement) => {
      root.style.setProperty("--ccs-footer-inset", "0px");
      root.style.setProperty("--ccs-toolbar-inset", "0px");
    });
    for (const name of ["double", "stacked", "toolbar-lg"]) {
      const buttons = await page.getByTestId(name).evaluate(boxes);
      for (const { radius } of buttons) expect(radius).toBe("0px");
    }
  });
});
