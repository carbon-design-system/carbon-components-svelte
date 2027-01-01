import { pixels } from "plautus";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz message sequence", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.goto("/viz-message-sequence.html");
    await expect(page.getByTestId("team")).toBeVisible();
  });

  testAxeInThemes();

  for (const dir of ["ltr", "rtl"] as const) {
    test(`texts stay inside, away from their line, in ${dir}`, async ({
      page,
    }) => {
      await setDirection(page, dir);
      const faults = await page.getByTestId("team").evaluate((node) => {
        const field = node.querySelector(".bx--viz-sequence__field");
        const inside = field?.getBoundingClientRect() as DOMRect;
        return [...node.querySelectorAll(".bx--viz-sequence__row")].flatMap(
          (row) => {
            const box = (part: string) =>
              row
                .querySelector(`.bx--viz-sequence__${part}`)
                ?.getBoundingClientRect() as DOMRect;
            const text = box("label");
            const line = box("line");
            const isOut =
              text.left < inside.left - 1 || text.right > inside.right + 1;
            const isOnLine = text.left < line.right && text.right > line.left;
            return isOut || isOnLine ? [row.textContent] : [];
          },
        );
      });
      expect(faults).toEqual([]);
    });
  }

  test("the arrow stays for a message without a sign", async ({ page }) => {
    const arrows = await page
      .getByTestId("team")
      .evaluate((node) =>
        [...node.querySelectorAll(".bx--viz-sequence__sign")].map((sign) =>
          [...sign.children]
            .filter((child) => getComputedStyle(child).display !== "none")
            .map((child) => child.matches(".bx--viz-sequence__arrow")),
        ),
      );
    expect(arrows).toEqual(
      [true, false, true, true, false, false, false, false, false].map(
        (isArrow) => [isArrow],
      ),
    );
  });

  test("narrow columns fit, and the columns stop at a drawn message", async ({
    page,
  }) => {
    const chart = page.getByTestId("agents");
    await chart.scrollIntoViewIfNeeded();
    const { overflow, clip } = await chart.evaluate((node) => {
      const scroll = node.querySelector(".bx--viz-sequence__scroll");
      const words = [...node.querySelectorAll(".bx--viz-sequence__text > *")];
      const { x, y, width } = words[2].getBoundingClientRect();
      return {
        overflow: scroll ? scroll.scrollWidth - scroll.clientWidth : Number.NaN,
        clip: { x, y, width, height: 1 },
      };
    });
    expect(overflow).toBe(0);
    const image = await pixels(await page.screenshot({ clip }));
    expect(image.count([]).commonest?.share).toBe(1);
  });

  test("the end is in view, and the names stay while it scrolls", async ({
    page,
  }) => {
    const short = page.getByTestId("short");
    const seen = () =>
      short.evaluate((node) => {
        const box = (part: string) =>
          [...node.querySelectorAll(`.bx--viz-sequence__${part}`)].map((part) =>
            part.getBoundingClientRect(),
          );
        const [scroll] = box("scroll");
        const [cast] = box("cast");
        const now = box("time--now")[0];
        return {
          names: Math.round(cast.top - scroll.top),
          now: now.bottom <= scroll.bottom + 1,
        };
      });
    expect(await seen()).toEqual({ names: 0, now: true });
    await short
      .locator(".bx--viz-sequence__scroll")
      .evaluate((node) => node.scrollTo(0, 40));
    expect(await seen()).toEqual({ names: 0, now: false });
  });

  test("the columns line up with their messages, and fill as one row", async ({
    page,
  }) => {
    const chart = page.getByTestId("columns");
    await chart.scrollIntoViewIfNeeded();
    const rows = () =>
      chart.evaluate((node) => {
        const columns = [
          ".bx--viz-sequence__times",
          ".bx--viz-sequence__column",
          ".bx--viz-sequence__messages",
        ].flatMap((name) => [...node.querySelectorAll(name)]);
        return columns.map((column) =>
          [...column.children].map((part) => ({
            top: Math.round(part.getBoundingClientRect().top),
            fill: getComputedStyle(
              part,
              part.matches("li") ? "::before" : undefined,
            ).backgroundColor,
          })),
        );
      });
    const [first, ...others] = await rows();
    expect(others).toHaveLength(4);
    for (const other of others) {
      expect(other.map(({ top }) => top)).toEqual(first.map(({ top }) => top));
      expect(other[2].fill).toBe(first[2].fill);
    }

    await chart
      .locator(".bx--viz-sequence__column--end .bx--viz-sequence__part")
      .nth(3)
      .hover();
    await expect
      .poll(async () => new Set((await rows()).map((row) => row[3].fill)).size)
      .toBe(1);
    expect((await rows())[0][3].fill).not.toBe(first[3].fill);
  });

  test("the times stay while the columns scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    const chart = page.getByTestId("columns");
    const lefts = () =>
      chart.evaluate((node) =>
        ["times", "column", "corner"].map((part) =>
          Math.round(
            node
              .querySelector(`.bx--viz-sequence__${part}`)
              ?.getBoundingClientRect().left ?? Number.NaN,
          ),
        ),
      );
    const before = await lefts();
    await chart
      .locator(".bx--viz-sequence__scroll")
      .evaluate((node) => node.scrollTo(100, 0));
    const after = await lefts();
    expect(after).toEqual([before[0], before[1] - 100, before[2]]);
  });

  test("the arrow keys keep the message in view below the names", async ({
    page,
  }) => {
    await page.getByTestId("team").evaluate((node) => {
      const scroll = node.querySelector<HTMLElement>(
        ".bx--viz-sequence__scroll",
      );
      if (scroll) scroll.style.maxBlockSize = "200px";
    });
    await page.getByTestId("team").getByRole("button").nth(8).focus();
    await page.keyboard.press("Home");
    const room = await page.getByTestId("team").evaluate((node) => {
      const cast = node.querySelector(".bx--viz-sequence__cast");
      const focused = document.activeElement?.getBoundingClientRect();
      return focused && cast
        ? focused.top - cast.getBoundingClientRect().bottom
        : Number.NaN;
    });
    expect(room).toBeGreaterThanOrEqual(0);
  });
});
