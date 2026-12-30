import type { Page } from "statius/test";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";
import { setDirection, setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

const background = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe("viz indicators", () => {
  for (const theme of ["white", "g100"]) {
    test(`have no accessibility violations in ${theme}`, async ({ page }) => {
      await page.goto("/viz-indicators.html");
      await setTheme(page, theme);
      await expect(page.getByTestId("variance")).toBeVisible();

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("draw their marks in system colors under forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/viz-indicators.html");
    const text = await cssColor(page, "CanvasText");

    const line = page.locator(".bx--sparkline__line").first();
    expect(await line.evaluate((el) => getComputedStyle(el).stroke)).toBe(text);
    // The error color, too: a series has one color on any background.
    const bar = page.locator(".bx--sparkline__bar").first();
    expect(await bar.evaluate((el) => getComputedStyle(el).fill)).toBe(text);

    expect(await background(page, ".bx--viz-share__fill")).toBe(text);
    expect(await background(page, ".bx--viz-variance__bar")).toBe(text);
    const fill = ".bx--viz-target__measure";
    expect(await background(page, `[data-testid=under-limit] ${fill}`)).toBe(
      text,
    );
    // Stripes, not Highlight, which is the color of a selected row.
    const stripes = await page
      .locator(`[data-testid=over-limit] ${fill}`)
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(stripes).toContain(text);
  });

  test("a variance shows its side of zero under forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/viz-indicators.html");
    const gaps = await page
      .locator(".bx--viz-variance__bar")
      .evaluateAll((bars) =>
        bars.map((bar) => {
          const half = bar.parentElement as HTMLElement;
          const [own, line] = [bar, half].map((el) =>
            el.getBoundingClientRect(),
          );
          return half.matches(".bx--viz-variance__half--positive")
            ? own.left - line.left - half.clientLeft
            : line.left + half.clientLeft + half.clientWidth - own.right;
        }),
      );
    expect(gaps.length).toBeGreaterThan(1);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1);
  });

  test("bars mirror right to left, a positive variance included", async ({
    page,
  }) => {
    await page.goto("/viz-indicators.html");
    // Distance from each bar's start to its track's, by the reading side.
    const starts = () =>
      page.evaluate(() => {
        const start = (el: Element | null) => {
          if (!el) throw new Error("missing");
          const box = el.getBoundingClientRect();
          return document.dir === "rtl" ? -box.right : box.left;
        };
        return ["share", "under-limit", "good"].map((id) => {
          const root = document.querySelector(`[data-testid=${id}]`);
          const track = root?.querySelector("[class*=__track]") ?? null;
          const bar =
            root?.querySelector(
              "[class*=__fill], [class*=__measure], [class*=__bar]",
            ) ?? null;
          return start(bar) - start(track);
        });
      });
    const ltr = await starts();
    await setDirection(page, "rtl");
    const rtl = await starts();
    for (const [i, value] of rtl.entries())
      expect(value).toBeCloseTo(ltr[i], 0);
    expect(ltr[2]).toBeGreaterThan(20);

    // The sign stays in front of the number.
    const signBeforeNumber = await page.evaluate(() => {
      const text = document.querySelector("[data-testid=good] bdi")?.firstChild;
      if (!text) throw new Error("no text");
      const x = (at: number) => {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        return range.getBoundingClientRect().left;
      };
      return x(0) < x(1);
    });
    expect(signBeforeNumber).toBe(true);
  });
});
