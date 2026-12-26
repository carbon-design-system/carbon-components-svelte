import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz small graphics", () => {
  for (const theme of ["white", "g100"]) {
    test(`have no accessibility violations in ${theme}`, async ({ page }) => {
      await page.goto("/viz-small-graphics.html");
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );
      await expect(page.getByTestId("kpi")).toBeVisible();

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("right to left, texts with a sign, a unit or a range keep their order", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html");
    await page.evaluate(() => {
      document.dir = "rtl";
    });
    // Texts whose characters aren't painted from left to right.
    const flipped = await page.evaluate(() => {
      const bad: string[] = [];
      let seen = 0;
      const walker = document.createTreeWalker(
        document.querySelector("#app") ?? document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const text = node.data;
        const parent = node.parentElement;
        if (!/\d/.test(text) || parent?.closest(".bx--visually-hidden")) {
          continue;
        }
        seen++;
        const lefts = [...text].flatMap((char, i) => {
          if (/\s/.test(char)) return [];
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          return [range.getBoundingClientRect().left];
        });
        if (lefts.some((left, i) => i > 0 && left < lefts[i - 1])) {
          bad.push(text);
        }
      }
      return { bad, seen };
    });
    expect(flipped.bad).toEqual([]);
    expect(flipped.seen).toBeGreaterThan(12);
  });

  test("full-width shares fill the box and keep one track length", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html");
    const { box, roots, tracks } = await page.evaluate(() => {
      const shares = document.querySelector('[data-testid="shares"]');
      const widths = (selector: string) =>
        [...(shares?.querySelectorAll(selector) ?? [])].map((each) =>
          Math.round(each.getBoundingClientRect().width),
        );
      return {
        box: Math.round(shares?.getBoundingClientRect().width ?? 0),
        roots: widths(".bx--viz-share"),
        tracks: widths(".bx--viz-share__track"),
      };
    });
    expect(roots).toEqual([box, box, box]);
    expect(new Set(tracks).size).toBe(1);
    expect(tracks[0]).toBeGreaterThan(96);
  });

  test("right to left, a step under way fills from its start", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html");
    const gap = () =>
      page.evaluate(() => {
        const step = document.querySelector(
          ".bx--viz-segments__segment--partial",
        );
        if (!step) throw new Error("no partial step");
        const fill = getComputedStyle(step, "::before");
        return {
          share: Number.parseFloat(fill.width) / step.clientWidth,
          direction: fill.direction,
        };
      });
    expect((await gap()).share).toBeCloseTo(0.5, 1);
    await page.evaluate(() => {
      document.dir = "rtl";
    });
    expect(await gap()).toEqual({
      share: expect.closeTo(0.5, 1),
      direction: "rtl",
    });
  });

  test("time runs from left to right in right-to-left", async ({ page }) => {
    await page.goto("/viz-small-graphics.html");
    await page.evaluate(() => {
      document.dir = "rtl";
    });
    for (const marks of [
      ".bx--viz-uptime__period",
      ".bx--viz-winloss__result",
      ".bx--viz-heat-strip__cell",
    ]) {
      const [first, second] = await page
        .locator(marks)
        .evaluateAll((els) =>
          els.slice(0, 2).map((el) => el.getBoundingClientRect().left),
        );
      expect(first).toBeLessThan(second);
    }
    const day = page.getByRole("button", { name: "Mar 4: Down" });
    await day.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: /^Mar 5/ })).toBeFocused();
  });

  test("a dot is centered on the tick of its value in both directions", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html");
    // Each value of the last two dots has a tick, and the last dot is larger.
    const centers = (part: string) =>
      page
        .getByTestId("dots")
        .locator(`.bx--viz-dot-strip__${part}`)
        .evaluateAll((els) =>
          els.slice(-2).map((el) => {
            const box = el.getBoundingClientRect();
            return box.left + box.width / 2;
          }),
        );
    const expectAligned = async () => {
      const [dots, ticks] = [await centers("dot"), await centers("tick")];
      expect(dots[0]).toBeCloseTo(ticks[0], 0);
      expect(dots[1]).toBeCloseTo(ticks[1], 0);
      return dots[1] - dots[0];
    };

    expect(await expectAligned()).toBeGreaterThan(20);
    await page.evaluate(() => {
      document.dir = "rtl";
    });
    expect(await expectAligned()).toBeLessThan(-20);
  });

  // The fixture loads viz.css before all.css, whose Tile styles come last.
  test("lays a card out whichever stylesheet loads first", async ({ page }) => {
    await page.goto("/viz-small-graphics.html");
    await expect(page.getByTestId("kpi")).toHaveCSS("display", "flex");
  });

  test("a linked card's content is as wide as a plain card's", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html");
    const rowWidth = (id: string) =>
      page
        .getByTestId(id)
        .locator(".bx--viz-kpi__row")
        .evaluate((el) => el.getBoundingClientRect().width);
    expect(await rowWidth("kpi-link")).toBe(await rowWidth("kpi"));
  });

  test("under forced colors, keeps a partial step and tells focus from selection", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/viz-small-graphics.html");
    const colors = await page.evaluate(() => {
      const probe = document.createElement("div");
      document.body.append(probe);
      const resolve = (name: string) => {
        probe.style.backgroundColor = name;
        return getComputedStyle(probe).backgroundColor;
      };
      const out = {
        text: resolve("CanvasText"),
        highlight: resolve("Highlight"),
      };
      probe.remove();
      return out;
    });
    expect(
      await page
        .locator(".bx--viz-segments__segment--partial")
        .evaluate((el) => getComputedStyle(el, "::before").backgroundColor),
    ).toBe(colors.text);

    const periods = page.getByTestId("uptime").getByRole("button");
    const outline = (at: number) =>
      periods.nth(at).evaluate((el) => getComputedStyle(el).outlineColor);
    await periods.nth(3).focus();
    await page.keyboard.press("ArrowRight");
    await expect(periods.nth(4)).toBeFocused();
    expect(await outline(4)).toBe(colors.highlight);
    expect(await outline(3)).toBe(colors.text);
  });

  test("under forced colors, keeps the line that joins the ends and the marks", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/viz-small-graphics.html");
    for (const line of [
      page.getByTestId("range").locator(".bx--viz-range__whisker"),
      page.getByTestId("record").locator(".bx--viz-winloss__track"),
    ]) {
      const { image, text } = await line.evaluate((el) => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "CanvasText";
        document.body.append(probe);
        const text = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { image: getComputedStyle(el).backgroundImage, text };
      });
      expect(image).toBe(`linear-gradient(${text}, ${text})`);
    }
  });

  test("in a narrow box, no text runs out and every bar keeps some length", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html?view=narrow");
    await expect(page.getByTestId("narrow-kpi")).toBeVisible();
    const { out, bars } = await page.evaluate(() => {
      const out: string[] = [];
      for (const root of document.querySelectorAll<HTMLElement>(
        "[data-testid^=narrow]",
      )) {
        const box = root.closest(".bx--stack")?.getBoundingClientRect();
        for (const part of [root, ...root.querySelectorAll("*")]) {
          if (part.closest(".bx--visually-hidden")) continue;
          if (part.getBoundingClientRect().right > (box?.right ?? 0) + 0.5) {
            out.push(`${root.dataset.testid}: ${part.className}`);
          }
        }
      }
      const width = (selector: string) =>
        document.querySelector(selector)?.getBoundingClientRect().width ?? 0;
      return {
        out,
        bars: [
          width(".bx--viz-comparison-bar__bar"),
          width(".bx--viz-rank-bars__bar"),
          width(".bx--viz-funnel-compare__bar"),
        ],
      };
    });
    expect(out).toEqual([]);
    for (const bar of bars) expect(bar).toBeGreaterThan(48);
  });

  test("in a column, the tracks line up whatever the number beside them", async ({
    page,
  }) => {
    await page.goto("/viz-small-graphics.html?view=column");
    const tracks = await page.evaluate(() =>
      ["variance", "bullet", "target"].map(
        (name) =>
          new Set(
            Array.from(
              document.querySelectorAll(`.bx--viz-${name}__track`),
              (track) => track.getBoundingClientRect().width.toFixed(1),
            ),
          ).size,
      ),
    );
    expect(tracks).toEqual([1, 1, 1]);
  });
});
