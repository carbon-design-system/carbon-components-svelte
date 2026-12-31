import { expect, type Page, test } from "statius";

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

const search = (page: Page) => page.evaluate(() => location.search);
const entries = (page: Page) => page.evaluate(() => history.length);

test.describe("queryParam with addHistory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/query-param.html");
  });

  test("Back leaves the item, however many were read", async ({ page }) => {
    const before = await entries(page);
    await press(page, "Item 1");
    await press(page, "Item 2");
    expect(await entries(page)).toBe(before + 1);

    await page.evaluate(() => history.back());
    await expect(page.getByTestId("item")).toHaveText("");
    expect(await search(page)).toBe("");
  });

  test("closing steps back, also after a reload", async ({ page }) => {
    const before = await entries(page);
    await press(page, "Item 1");
    await page.reload();
    await expect(page.getByTestId("item")).toHaveText("1");
    await press(page, "Close");
    await expect.poll(() => search(page)).toBe("");

    // The next item takes the place of the entry that was left.
    await press(page, "Item 2");
    await expect.poll(() => search(page)).toBe("?item=2");
    expect(await entries(page)).toBe(before + 1);
  });

  test("closing keeps another parameter that changed", async ({ page }) => {
    await press(page, "Item 1");
    await press(page, "Waiting");
    await press(page, "Close");
    await expect.poll(() => search(page)).toBe("?status=waiting");
    await expect(page.getByTestId("status")).toHaveText("waiting");
  });

  test("closing ends at the URL it shows, not at the older one", async ({
    page,
  }) => {
    await press(page, "Item 1");
    await page.evaluate(() => history.back());
    await expect(page.getByTestId("item")).toHaveText("");
    await press(page, "Waiting");
    await page.evaluate(() => history.forward());
    await expect(page.getByTestId("status")).toHaveText("open");
    await press(page, "Close");
    await expect.poll(() => search(page)).toBe("");
    await expect(page.getByTestId("status")).toHaveText("open");
  });

  test("keeps what is set while it steps back", async ({ page }) => {
    await press(page, "Item 1");
    await press(page, "Reopen");
    await expect.poll(() => search(page)).toBe("?item=3&status=done");
    await expect(page.getByTestId("item")).toHaveText("3");
    await expect(page.getByTestId("status")).toHaveText("done");
  });

  test("two values close together, each only once", async ({ page }) => {
    await page.evaluate(() => scrollTo(0, 1000));
    await press(page, "Item 22");
    await press(page, "Notes");
    await page.evaluate(() => scrollTo(0, 3000));
    await press(page, "Close both");
    await expect.poll(() => search(page)).toBe("");
    const { items, top } = await page.evaluate(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return {
        items: (window as unknown as { items: string[] }).items,
        top: scrollY,
      };
    });
    expect(items).toEqual(["", "22", ""]);
    expect(top).toBe(3000);
  });

  test("closing doesn't scroll the page", async ({ page }) => {
    await page.evaluate(() => scrollTo(0, 1000));
    await press(page, "Item 22");
    await page.evaluate(() => {
      scrollTo(0, 3000);
      const painted: number[] = [];
      Object.assign(window, { painted });
      const record = () => {
        painted.push(scrollY);
        if (painted.length < 20) requestAnimationFrame(record);
      };
      // The store asks for its frame first, so this reads what is painted.
      addEventListener("popstate", () => requestAnimationFrame(record));
    });
    await press(page, "Close");
    await page.waitForFunction(
      () => (window as unknown as { painted: number[] }).painted.length === 20,
    );
    const painted = await page.evaluate(() => [
      ...new Set((window as unknown as { painted: number[] }).painted),
    ]);
    expect(painted).toEqual([3000]);
    expect(await page.evaluate(() => history.scrollRestoration)).toBe("auto");
    expect(await search(page)).toBe("");
  });

  test("Back after a quick reopen returns to the place in the list", async ({
    page,
  }) => {
    await page.evaluate(() => scrollTo(0, 1000));
    await press(page, "Item 22");
    await page.evaluate(() => scrollTo(0, 3000));
    await press(page, "Reopen");
    await expect.poll(() => search(page)).toBe("?item=3&status=done");
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => scrollY)).toBe(3000);

    await page.evaluate(() => {
      scrollTo(0, 200);
      history.back();
    });
    await expect.poll(() => search(page)).toBe("");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(3000);
    expect(await page.evaluate(() => history.scrollRestoration)).toBe("auto");
  });
});
