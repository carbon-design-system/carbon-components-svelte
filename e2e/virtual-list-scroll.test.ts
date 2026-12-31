import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { layoutSettled } from "./helpers/timers";

/** Row `index`'s edges, from the top of the pane it scrolls in. */
function readRow(page: Page, index: number) {
  return page.getByTestId("pane").evaluate((pane, index) => {
    const row = pane.querySelector(`[data-row="${index}"]`);
    if (!row) return null;
    const { top, bottom } = row.getBoundingClientRect();
    const start = pane.getBoundingClientRect().top + pane.clientTop;
    return { top: Math.round(top - start), bottom: Math.round(bottom - start) };
  }, index);
}

async function goTo(page: Page, index: number, block: string) {
  await page.getByTestId("index").fill(String(index));
  await page.getByTestId("block").selectOption(block);
  await page.getByRole("button", { name: "Go" }).click();
}

const lastRow = (page: Page) =>
  page.getByTestId("pane").evaluate((pane) => {
    const rows = pane.querySelectorAll("[data-row]");
    return Number(rows[rows.length - 1]?.getAttribute("data-row"));
  });

const scrollerOf = (page: Page, external: boolean): Locator =>
  page.getByTestId(external ? "pane" : "list");

test.describe("VirtualList scrolling", () => {
  test("fill follows the height of the parent", async ({ page }) => {
    await page.goto("/virtual-list-scroll.html");
    const list = page.getByTestId("list");
    await expect(list).toHaveCSS("height", "300px");
    const before = await lastRow(page);

    await page.getByTestId("pane").evaluate((el) => {
      el.style.height = "600px";
    });
    await expect(list).toHaveCSS("height", "600px");
    await expect.poll(() => lastRow(page)).toBeGreaterThan(before + 6);
  });

  test("fill follows a parent that gets a height and loses it", async ({
    page,
  }) => {
    await page.goto("/virtual-list-scroll.html?auto");
    // The browser reports a resize that sets off another in one frame.
    await page.evaluate(() => {
      window.addEventListener("error", ({ message }) => {
        document.body.dataset.error = message;
      });
    });
    const list = page.getByTestId("list");
    for (const [parent, height] of [
      ["auto", "200px"],
      ["360px", "360px"],
      ["auto", "200px"],
      ["500px", "500px"],
    ]) {
      await page.getByTestId("pane").evaluate((pane, parent) => {
        pane.style.height = parent;
      }, parent);
      await expect(list).toHaveCSS("height", height);
    }
    await expect.poll(() => lastRow(page)).toBeGreaterThan(11);
    expect(await page.evaluate(() => document.body.dataset.error)).toBe(
      undefined,
    );
  });

  test("fill is containerHeight tall in a parent without a height", async ({
    page,
  }) => {
    await page.goto("/virtual-list-scroll.html?auto");
    await expect(page.getByTestId("list")).toHaveCSS("height", "200px");
    expect(await lastRow(page)).toBeLessThan(20);
  });

  for (const { name, open, follow, external } of [
    {
      name: "fixed rows",
      open: (page: Page) => page.goto("/virtual-list-scroll.html"),
      follow: (page: Page) => page.goto("/virtual-list-scroll.html?follow"),
      external: false,
    },
    {
      name: "measured rows",
      open: (page: Page) => page.goto("/virtual-list-scroll.html?measured"),
      follow: (page: Page) =>
        page.goto("/virtual-list-scroll.html?measured&follow"),
      external: false,
    },
    {
      name: "an outer scroller",
      open: (page: Page) =>
        page.goto("/virtual-list-scroll.html?measured&external"),
      follow: (page: Page) =>
        page.goto("/virtual-list-scroll.html?measured&external&follow"),
      external: true,
    },
  ]) {
    test(`scrollToIndex puts a far row where it's asked to, with ${name}`, async ({
      page,
    }) => {
      await open(page);
      await expect(page.getByTestId("list")).toBeVisible();
      const height = 300;

      await goTo(page, 1200, "start");
      await layoutSettled(scrollerOf(page, external));
      await expect.poll(async () => (await readRow(page, 1200))?.top).toBe(0);

      await goTo(page, 300, "end");
      await layoutSettled(scrollerOf(page, external));
      await expect
        .poll(async () => (await readRow(page, 300))?.bottom)
        .toBe(height);

      await goTo(page, 1700, "center");
      await layoutSettled(scrollerOf(page, external));
      await expect
        .poll(async () => {
          const row = await readRow(page, 1700);
          return row && Math.abs((row.top + row.bottom - height) / 2) <= 1;
        })
        .toBe(true);

      // In view already, so nothing moves.
      const before = await readRow(page, 1700);
      await goTo(page, 1701, "nearest");
      await layoutSettled(scrollerOf(page, external));
      expect(await readRow(page, 1700)).toEqual(before);
    });

    test(`followEnd holds what is read when the oldest rows go, with ${name} @webkit`, async ({
      page,
    }) => {
      await follow(page);
      const scroller = scrollerOf(page, external);
      await expect
        .poll(async () => (await readRow(page, 1999))?.bottom)
        .toBe(300);
      const topOf = (id: number) =>
        page.getByTestId("pane").evaluate((pane, id) => {
          const row = pane.querySelector(`[data-id="${id}"]`);
          return row && Math.round(row.getBoundingClientRect().top);
        }, id);

      await scroller.evaluate((el) => {
        el.scrollTop -= 4000;
      });
      await expect(page.getByTestId("at-end")).toHaveText("false");
      await layoutSettled(scroller);
      const id = await page.getByTestId("pane").evaluate((pane) => {
        const top = pane.getBoundingClientRect().top;
        const row = [...pane.querySelectorAll<HTMLElement>("[data-id]")].find(
          (row) => row.getBoundingClientRect().top >= top,
        );
        return Number(row?.dataset.id);
      });
      const reading = Number(await topOf(id));
      for (let i = 0; i < 4; i++) {
        await page.getByRole("button", { name: "Roll" }).click();
        await layoutSettled(scroller);
        // Measured rows sit at fractions of a pixel.
        expect(Math.abs(Number(await topOf(id)) - reading)).toBeLessThan(2);
      }

      await scroller.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(page.getByTestId("at-end")).toHaveText("true");
      await page.getByRole("button", { name: "Roll" }).click();
      await expect
        .poll(async () => (await readRow(page, 1999))?.bottom)
        .toBe(300);
    });

    test(`followEnd holds what is read near the end of a list that gets shorter, with ${name} @webkit`, async ({
      page,
    }) => {
      await follow(page);
      const scroller = scrollerOf(page, external);
      await expect
        .poll(async () => (await readRow(page, 1999))?.bottom)
        .toBe(300);
      await scroller.evaluate((el) => {
        el.scrollTop -= 200;
      });
      await expect(page.getByTestId("at-end")).toHaveText("false");
      await layoutSettled(scroller);
      const reading = await page.getByTestId("pane").evaluate((pane) => {
        const { top } = pane.getBoundingClientRect();
        const row = [...pane.querySelectorAll<HTMLElement>("[data-id]")].find(
          (row) => row.getBoundingClientRect().top >= top,
        );
        return row?.dataset.id;
      });
      const topOf = () =>
        page
          .locator(`[data-id="${reading}"]`)
          .evaluate((row) => row.getBoundingClientRect().top);
      const before = await topOf();

      await page.getByRole("button", { name: "Trim" }).click();
      await layoutSettled(scroller);
      // The browser cuts the position to a whole pixel.
      expect(Math.abs((await topOf()) - before)).toBeLessThanOrEqual(1);
    });

    test(`followEnd stays at the end until the reader scrolls up, with ${name} @webkit`, async ({
      page,
    }) => {
      await follow(page);
      const scroller = scrollerOf(page, external);
      await expect
        .poll(async () => (await readRow(page, 1999))?.bottom)
        .toBe(300);

      await page.getByRole("button", { name: "Append" }).click();
      await expect
        .poll(async () => (await readRow(page, 2019))?.bottom)
        .toBe(300);
      await expect(page.getByTestId("at-end")).toHaveText("true");

      await scroller.evaluate((el) => {
        el.scrollTop -= 150;
      });
      await expect(page.getByTestId("at-end")).toHaveText("false");
      await layoutSettled(scroller);
      const reading = await readRow(page, 2010);
      await page.getByRole("button", { name: "Append" }).click();
      await layoutSettled(scroller);
      expect(await readRow(page, 2010)).toEqual(reading);

      // Back at the end, it follows again.
      await scroller.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(page.getByTestId("at-end")).toHaveText("true");
      await page.getByRole("button", { name: "Append" }).click();
      await expect
        .poll(async () => (await readRow(page, 2059))?.bottom)
        .toBe(300);
    });
  }
});
