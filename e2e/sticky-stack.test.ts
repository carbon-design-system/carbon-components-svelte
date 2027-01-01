import { expect, test } from "./helpers/host";

const top = (page, testId: string) =>
  page
    .getByTestId(testId)
    .evaluate((node: Element) => node.getBoundingClientRect().top);
const height = (page, testId: string) =>
  page
    .getByTestId(testId)
    .evaluate((node: Element) => node.getBoundingClientRect().height);

test.describe("sticky stacked offsets", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sticky-stack.html");
    await page.evaluate(() => document.fonts.ready);
  });

  test("a PageHeader sticks below the Header and a Toolbar below both", async ({
    page,
  }) => {
    const headerHeight = await height(page, "page-header");
    const toolbarHeight = await height(page, "toolbar");
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.style.getPropertyValue(
            "--ccs-sticky-offset",
          ),
        ),
      )
      .toBe(`${48 + headerHeight + toolbarHeight}px`);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => top(page, "page-header")).toBe(48);
    await expect.poll(() => top(page, "toolbar")).toBe(48 + headerHeight);
    await expect(page.getByTestId("page-header")).toHaveClass(
      /bx--page-header--stuck/,
    );
    await expect(page.getByTestId("toolbar")).toHaveClass(
      /bx--table-toolbar--stuck/,
    );
  });

  test("the bars and a side panel stand below a ShellBanner too", async ({
    page,
  }) => {
    await page.goto("/sticky-stack.html?banner&panel");
    await page.evaluate(() => window.scrollTo(0, 1200));

    const shell = 48 + (await height(page, "banner"));
    await expect.poll(() => top(page, "page-header")).toBe(shell);
    await expect
      .poll(() => top(page, "toolbar"))
      .toBe(shell + (await height(page, "page-header")));
    await expect.poll(() => top(page, "panel")).toBe(shell);
  });

  test("the bars stand below a sticky ShellBanner in Content", async ({
    page,
  }) => {
    await page.goto("/sticky-stack.html?content");
    await page.evaluate(() => window.scrollTo(0, 1200));

    await expect.poll(() => top(page, "content-banner")).toBe(48);
    await expect
      .poll(() => top(page, "page-header"))
      .toBe(48 + (await height(page, "content-banner")));
  });

  test("a link lands below the bars with scroll-padding-top", async ({
    page,
  }) => {
    await page.addStyleTag({
      content: "html { scroll-padding-top: var(--ccs-sticky-offset); }",
    });
    const readOffset = () =>
      page.evaluate(() =>
        Number.parseFloat(
          document.documentElement.style.getPropertyValue(
            "--ccs-sticky-offset",
          ),
        ),
      );
    // Once the bars are measured, past the Header's 48px.
    await expect.poll(readOffset).toBeGreaterThan(48 + 48);
    const offset = await readOffset();

    await page.getByTestId("link").click();
    await expect
      .poll(() =>
        page
          .locator("#region-6")
          .evaluate((node) => Math.round(node.getBoundingClientRect().top)),
      )
      .toBe(Math.round(offset));
  });

  test("bars in a Modal stick at the edge of its scrolling content", async ({
    page,
  }) => {
    await page.goto("/sticky-stack.html?modal");
    const places = () =>
      page.evaluate(() => {
        const box = document.querySelector(".bx--modal-content");
        const edge = box?.getBoundingClientRect().top ?? Number.NaN;
        const at = (selector: string) => {
          const rect = document
            .querySelector(selector)
            ?.getBoundingClientRect();
          return rect && { top: rect.top - edge, bottom: rect.bottom - edge };
        };
        return {
          lead: at("[data-testid=lead]"),
          toolbar: at("[data-testid=modal-toolbar]"),
          header: at(".bx--diff-viewer__header"),
        };
      });
    const rest = await places();
    expect(rest.lead?.top).toBe(8);
    expect(rest.toolbar?.top).toBe(48);

    await page
      .locator(".bx--modal-content")
      .evaluate((box) => box.scrollTo(0, 400));
    await expect.poll(() => places().then((now) => now.toolbar?.top)).toBe(0);
    const now = await places();
    expect(now.header?.top).toBe(now.toolbar?.bottom);
  });
});

test("content passes under every sticky bar", async ({ page }) => {
  await page.goto("/sticky-stack.html?sections");
  await expect(page.getByTestId("actions")).toBeVisible();
  const covered = await page.evaluate(async () => {
    const found = new Set<string>();
    const bars = ["page-header", "toolbar", "actions"].map(
      (id) => document.querySelector(`[data-testid="${id}"]`) as Element,
    );
    for (let y = 0; y < document.documentElement.scrollHeight; y += 8) {
      window.scrollTo(0, y);
      // eslint-disable-next-line no-await-in-loop -- one position at a time
      await new Promise(requestAnimationFrame);
      for (const bar of bars) {
        const box = bar.getBoundingClientRect();
        for (let x = 8; x < box.width; x += 24) {
          const top = document.elementFromPoint(x, box.top + box.height / 2);
          const above =
            top && !bar.contains(top) && !bars.some((b) => b.contains(top));
          if (above && !top.closest(".bx--header")) {
            found.add(`${top.className} over ${bar.className}`);
          }
        }
      }
    }
    return [...found];
  });
  expect(covered).toEqual([]);
});
