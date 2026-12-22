import { expect, test } from "./helpers/host";

test.describe("ProgressBar", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/progress-bar.html");
  });

  // A visually hidden label must not leave its row behind. The unit tests
  // can only see the class; the indent or blank row it causes needs layout.
  for (const kind of ["default", "inline", "indented"]) {
    test(`hideLabel leaves no space before the ${kind} track`, async ({
      page,
    }) => {
      const root = page.getByTestId(`hidden-label-${kind}`);
      const track = root.getByRole("progressbar");

      const rootBox = await root.boundingBox();
      const trackBox = await track.boundingBox();
      if (!rootBox || !trackBox) throw new Error("not rendered");

      expect(trackBox.x).toBeCloseTo(rootBox.x, 0);
      expect(trackBox.y).toBeCloseTo(rootBox.y, 0);
    });
  }

  // The value text is English here, so "1 of 4 complete" must read in that
  // order even when the page is right to left.
  test("keeps the value text in reading order in RTL", async ({ page }) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const order = await page.evaluate(() => {
      const el = document.querySelector(
        "[data-testid=value-text] .bx--progress-bar__value-text",
      );
      const text = el?.firstChild;
      if (!text?.textContent) throw new Error("no value text");
      const left = (index: number) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        return range.getBoundingClientRect().left;
      };
      return {
        text: text.textContent,
        first: left(0),
        last: left(text.textContent.length - 1),
      };
    });
    expect(order.text).toBe("1 of 4 complete");
    expect(order.first).toBeLessThan(order.last);
  });

  test("puts the value text at the end of the label row in RTL", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const root = page.getByTestId("value-text");
    const rootBox = await root.boundingBox();
    const valueBox = await root
      .locator(".bx--progress-bar__value-text")
      .boundingBox();
    if (!rootBox || !valueBox) throw new Error("not rendered");

    expect(valueBox.x).toBeCloseTo(rootBox.x, 0);
  });

  test("paints the track with border-subtle, as in v11", async ({ page }) => {
    const subtle = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--cds-border-subtle)";
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });
    await expect(
      page
        .getByTestId("hidden-label-default")
        .locator(".bx--progress-bar__track"),
    ).toHaveCSS("background-color", subtle);
  });
});

test("ProgressBar and Meter fill from the right in RTL", async ({ page }) => {
  await page.goto("/progress-bar.html");
  const insets = await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    // Distance from the track's right edge, as a share of its width.
    const fromRight = (track: string, part: string) => {
      const outer = document.querySelector(track)?.getBoundingClientRect();
      const inner = document
        .querySelector(`${track} ${part}`)
        ?.getBoundingClientRect();
      if (!outer || !inner) throw new Error(`no ${part}`);
      return Math.round(((outer.right - inner.right) / outer.width) * 100);
    };
    const meter = "[data-testid=meter] .bx--meter__track";
    return {
      progress: fromRight(
        "[data-testid=value-text] .bx--progress-bar__track",
        ".bx--progress-bar__bar",
      ),
      meter: fromRight(meter, ".bx--meter__bar"),
      threshold: fromRight(meter, ".bx--meter__threshold"),
    };
  });
  expect(insets).toEqual({ progress: 0, meter: 0, threshold: 70 });
});

test("a Meter's value stays on one line beside a label that wraps", async ({
  page,
}) => {
  await page.goto("/progress-bar.html");
  const value = page
    .getByTestId("meter-narrow")
    .locator(".bx--meter__value-text");
  expect((await value.boundingBox())?.height).toBeLessThan(17);
});
