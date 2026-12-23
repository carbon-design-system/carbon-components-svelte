import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const SHELL_HEADER = 48;

/** Tops and starts of a table's first header cell and of the cell below it. */
function read(page: Page, testId = "first") {
  return page.evaluate((testId) => {
    const root = document.querySelector(`[data-testid="${testId}"]`);
    const head = root?.querySelector("thead th:nth-child(3)");
    const cell = root?.querySelector("tbody td:nth-child(3)");
    const content = root?.querySelector(".bx--data-table-content");
    return {
      top: head?.getBoundingClientRect().top ?? -1,
      bottom: head?.getBoundingClientRect().bottom ?? -1,
      x: head?.getBoundingClientRect().x ?? -1,
      cellX: cell?.getBoundingClientRect().x ?? -1,
      stuck: !!content?.matches(".bx--data-table-content--page-head-stuck"),
    };
  }, testId);
}

function scrollTo(page: Page, y: number) {
  return page.evaluate((y) => window.scrollTo(0, y), y);
}

test.describe("DataTable stickyHeader=page", () => {
  test("a table that fits sticks its header below the Header", async ({
    page,
  }) => {
    await page.goto("/data-table-page-head.html");
    await page.evaluate(() => document.fonts.ready);
    const start = await read(page);
    expect(start.top).toBeGreaterThan(SHELL_HEADER);
    expect(start.stuck).toBe(false);

    await scrollTo(page, 700);
    await expect
      .poll(() => read(page))
      .toMatchObject({
        top: SHELL_HEADER,
        stuck: true,
      });

    await scrollTo(page, 0);
    await expect
      .poll(() => read(page))
      .toMatchObject({
        top: start.top,
        stuck: false,
      });
  });

  test("a second table's header takes the same place", async ({ page }) => {
    await page.goto("/data-table-page-head.html");
    await scrollTo(page, 2400);
    await expect
      .poll(() => read(page, "second"))
      .toMatchObject({
        top: SHELL_HEADER,
        stuck: true,
      });
    expect((await read(page)).top).toBeLessThan(0);
  });

  for (const query of ["wide", "wide&rtl"]) {
    test(`a wide table sticks and scrolls sideways (${query})`, async ({
      page,
    }) => {
      await page.goto(`/data-table-page-head.html?${query}`);
      const oneAxis = await page.evaluate(() => {
        const box = document.createElement("div");
        box.style.overflow = "auto clip";
        document.body.append(box);
        const { overflowY } = getComputedStyle(box);
        box.remove();
        return overflowY === "clip";
      });
      test.skip(!oneAxis, "No single-axis scroll containers");
      await page.setViewportSize({ width: 600, height: 700 });
      const start = await read(page);
      await scrollTo(page, 700);
      await page.evaluate(() => {
        const content = document.querySelector(".bx--data-table-content");
        content?.scrollBy(document.dir === "rtl" ? -200 : 200, 0);
      });
      await expect
        .poll(() => read(page))
        .toMatchObject({
          top: SHELL_HEADER,
          stuck: true,
        });
      const scrolled = await read(page);
      expect(Math.abs(scrolled.x - start.x)).toBe(200);
      expect(scrolled.cellX).toBe(scrolled.x);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }

  test("the header sticks below a sticky toolbar", async ({ page }) => {
    await page.goto("/data-table-page-head.html?toolbar");
    await scrollTo(page, 700);
    const toolbarBottom = () =>
      page.evaluate(
        () =>
          document.querySelector(".bx--table-toolbar")?.getBoundingClientRect()
            .bottom ?? -1,
      );
    await expect
      .poll(async () => (await read(page)).top)
      .toBe(await toolbarBottom());
    expect(await toolbarBottom()).toBeGreaterThan(SHELL_HEADER);
  });

  test("Shift+Tab doesn't leave a control under the header", async ({
    page,
  }) => {
    await page.goto("/data-table-page-head.html");
    await scrollTo(page, 700);
    await expect.poll(async () => (await read(page)).stuck).toBe(true);
    await page.evaluate(() => {
      const buttons = [
        ...document.querySelectorAll<HTMLElement>("tbody button"),
      ];
      const inView = buttons.findIndex(
        (button) => button.getBoundingClientRect().top > 200,
      );
      buttons[inView].focus({ preventScroll: true });
    });
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Shift+Tab");
      const top = await page.evaluate(
        () =>
          document.activeElement?.closest("td")?.getBoundingClientRect().top ??
          -1,
      );
      expect(top).toBeGreaterThanOrEqual((await read(page)).bottom - 1);
    }
  });

  test("turning it off puts the header back in the flow", async ({ page }) => {
    await page.goto("/data-table-page-head.html");
    await page.getByRole("button", { name: "Unstick" }).click();
    await scrollTo(page, 700);
    await expect.poll(async () => (await read(page)).top).toBeLessThan(0);
    expect((await read(page)).stuck).toBe(false);
  });
});
