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
