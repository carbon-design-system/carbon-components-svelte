import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";
import { nextFrames } from "./helpers/timers";

/** What the pane, the table and the box that scrolls take, in pixels. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect() as DOMRect;
    const pane = box("[data-testid=pane]");
    const table = box(".bx--data-table-container");
    const rows = [...document.querySelectorAll("tbody tr")];
    // The box that scrolls the rows, or the table's own without one.
    const scroller = [
      ".bx--data-table-virtual",
      ".bx--data-table_inner-container",
      ".bx--data-table-content",
    ]
      .map((selector) => document.querySelector(selector))
      .find(Boolean) as HTMLElement;
    const last = [...rows]
      .reverse()
      .find((row) => !row.hasAttribute("aria-hidden"))
      ?.getBoundingClientRect();
    return {
      pane: Math.round(pane.height),
      table: Math.round(table.height),
      end: Math.round(pane.bottom - table.bottom),
      page: document.documentElement.scrollHeight - window.innerHeight,
      scrolls: scroller.scrollHeight > scroller.clientHeight,
      header: Math.round(
        box("thead th").top - scroller.getBoundingClientRect().top,
      ),
      covered:
        !!last && last.bottom >= scroller.getBoundingClientRect().bottom - 1,
      rows: rows.length,
    };
  });

test.describe("DataTable fill", () => {
  for (const [name, query] of [
    ["virtualized", ""],
    ["virtualized with a sticky header", "sticky"],
    ["with every row", "all&rows=60"],
  ]) {
    test(`is as high as its pane, and follows it, ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 900 });
      await page.goto(`/data-table-fill.html?${query}`);
      await expect.poll(async () => (await measure(page)).table).toBe(400);
      expect(await measure(page)).toMatchObject({
        end: 0,
        page: 0,
        scrolls: true,
        header: 0,
        covered: true,
      });

      await page.getByTestId("pane").evaluate((pane) => {
        pane.style.blockSize = "700px";
      });
      await expect
        .poll(() => measure(page))
        .toMatchObject({ table: 700, end: 0, scrolls: true, covered: true });

      // What comes above the table takes from the rows.
      await page.getByRole("button", { name: "Banner" }).click();
      await expect
        .poll(() => measure(page))
        .toMatchObject({ end: 0, scrolls: true, covered: true });
      expect((await measure(page)).table).toBeLessThan(660);
    });
  }

  test("keeps the header while the rows scroll", async ({ page }) => {
    await page.goto("/data-table-fill.html");
    await expect.poll(async () => (await measure(page)).table).toBe(400);
    await page.locator(".bx--data-table-virtual").evaluate((box) => {
      box.scrollTop = 20_000;
    });
    await expect(page.getByRole("cell", { name: "PO-48630" })).toBeVisible();
    expect(await measure(page)).toMatchObject({ header: 0, covered: true });
  });

  test("leaves room for a pagination below it", async ({ page }) => {
    await page.goto("/data-table-fill.html?parent=pagination&all&rows=60");
    const pagination = page.locator(".bx--pagination");
    const pane = await page.getByTestId("pane").boundingBox();
    await expect
      .poll(async () => {
        const box = await pagination.boundingBox();
        return box && pane && Math.round(box.y + box.height - pane.y);
      })
      .toBe(400);
  });

  test("is as high as its rows when they are few", async ({ page }) => {
    await page.goto("/data-table-fill.html?rows=3");
    await expect(page.getByRole("cell", { name: "PO-48002" })).toBeVisible();
    const { scrolls, table } = await measure(page);
    expect(scrolls).toBe(false);
    expect(table).toBe(400);
  });

  test("follows a Splitter, also after its pane was closed", async ({
    page,
  }) => {
    await page.goto("/data-table-fill.html?parent=splitter");
    const separator = page.getByRole("separator", { name: "Resize" });
    const height = async () => (await measure(page)).table;
    await expect.poll(height).toBe(240);
    await separator.focus();
    await page.keyboard.press("Home");
    await expect.poll(height).toBe(0);
    await page.keyboard.press("End");
    await expect.poll(height).toBe(400);
    expect(await measure(page)).toMatchObject({ scrolls: true, covered: true });
  });

  test("a closed pane that opens gets its rows", async ({ page }) => {
    await page.goto("/data-table-fill.html?parent=closed");
    await page.getByTestId("pane").evaluate((pane) => {
      pane.style.blockSize = "500px";
    });
    await expect
      .poll(() => measure(page))
      .toMatchObject({ table: 500, scrolls: true, covered: true });
  });

  for (const query of ["", "&sticky", "&all&rows=20"]) {
    test(`changes nothing in a parent without a height (${query || "virtualized"})`, async ({
      page,
    }) => {
      await page.goto(`/data-table-fill.html?parent=auto&off${query}`);
      await expect(page.getByRole("cell", { name: "PO-48002" })).toBeVisible();
      const without = await measure(page);
      await page.goto(`/data-table-fill.html?parent=auto${query}`);
      await expect.poll(() => measure(page)).toEqual(without);
    });
  }

  for (const [name, query] of [
    ["virtualized", ""],
    ["virtualized with a sticky header", "&sticky"],
    ["with every row", "&all&rows=60"],
  ]) {
    test(`follows a parent that gets a height and loses it, ${name}`, async ({
      page,
    }) => {
      await page.goto(`/data-table-fill.html?parent=auto&off${query}`);
      await expect(page.getByRole("cell", { name: "PO-48002" })).toBeVisible();
      const natural = (await measure(page)).table;

      await page.goto(`/data-table-fill.html?parent=auto${query}`);
      // The browser reports a resize that sets off another in one frame.
      await page.evaluate(() => {
        window.addEventListener("error", ({ message }) => {
          document.body.dataset.error = message;
        });
      });
      const setHeight = (height: string) =>
        page.getByTestId("pane").evaluate((pane, height) => {
          pane.style.blockSize = height;
        }, height);
      const height = async () => (await measure(page)).table;
      await expect.poll(height).toBe(natural);
      await setHeight("360px");
      await expect.poll(height).toBe(360);
      expect(await measure(page)).toMatchObject({
        end: 0,
        scrolls: true,
        covered: true,
      });
      await setHeight("auto");
      await expect.poll(height).toBe(natural);
      await setHeight("300px");
      await expect.poll(height).toBe(300);
      // And stays there.
      await nextFrames(page);
      expect(await height()).toBe(300);
      expect(await page.evaluate(() => document.body.dataset.error)).toBe(
        undefined,
      );
    });
  }

  test("keeps its scroll position while its pane is closed", async ({
    page,
  }) => {
    await page.goto("/data-table-fill.html?parent=splitter");
    await expect.poll(async () => (await measure(page)).table).toBe(240);
    const box = page.locator(".bx--data-table-virtual");
    await box.evaluate((node) => {
      node.scrollTop = 5000;
    });
    const separator = page.getByRole("separator", { name: "Resize" });
    await separator.focus();
    await page.keyboard.press("Home");
    await expect.poll(async () => (await measure(page)).table).toBe(0);
    await page.keyboard.press("End");
    await expect.poll(async () => (await measure(page)).table).toBe(400);
    expect(await box.evaluate((node) => node.scrollTop)).toBe(5000);
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/data-table-fill.html?sticky");
    await expect.poll(async () => (await measure(page)).table).toBe(400);
    await parity(page).toHold("axe", { include: "#app" });
  });
});
