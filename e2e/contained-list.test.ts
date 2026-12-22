import { expect, test } from "./helpers/host";

test.describe("ContainedList", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contained-list.html");
  });

  test("renders contained list", async ({ page }) => {
    await expect(page.getByTestId("contained-list")).toBeVisible();
    await expect(page.getByText("List title")).toBeVisible();
    await expect(page.getByText("Item 1")).toBeVisible();
    await expect(page.getByText("Item 2")).toBeVisible();
  });

  test("clicking interactive item triggers handler", async ({ page }) => {
    await expect(page.getByTestId("clicked-item")).toHaveText("none");

    await page.getByRole("button", { name: "Item 1" }).click();
    await expect(page.getByTestId("clicked-item")).toHaveText("1");

    await page.getByRole("button", { name: "Item 2" }).click();
    await expect(page.getByTestId("clicked-item")).toHaveText("2");
  });

  test("link item has no native underline", async ({ page }) => {
    const link = page.getByTestId("link-item");
    await expect(link).toHaveCSS("text-decoration-line", "none");
  });

  test("search slot stays under the header while the list scrolls", async ({
    page,
  }) => {
    const scroller = page.getByTestId("search-scroller");
    await expect(scroller.getByRole("searchbox")).toBeVisible();
    await scroller.evaluate((el) => {
      el.scrollTop = 300;
    });
    // The header sticks at the top and the search sticks right below it.
    const gap = await scroller.evaluate((el) => {
      const header = el.querySelector(".bx--contained-list__header");
      const search = el.querySelector(".bx--search");
      if (!header || !search) throw new Error("missing header or search");
      return Math.round(
        search.getBoundingClientRect().top -
          header.getBoundingClientRect().bottom,
      );
    });
    expect(gap).toBe(0);
  });
});

test("clickable rows start under the title in right-to-left", async ({
  page,
}) => {
  await page.goto("/contained-list.html");
  const list = page.getByTestId("contained-list");
  await expect(list).toBeVisible();
  const { title, rows } = await list.evaluate((el) => {
    document.documentElement.dir = "rtl";
    const right = (node: Element) => {
      const words = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      while (words.nextNode() && !words.currentNode.nodeValue?.trim());
      const range = document.createRange();
      range.selectNodeContents(words.currentNode);
      return Math.round(range.getBoundingClientRect().right);
    };
    const label = el.querySelector(".bx--contained-list__label");
    if (!label) throw new Error("no title");
    return {
      title: right(label),
      rows: [...el.querySelectorAll(".bx--contained-list-item__content")].map(
        right,
      ),
    };
  });
  expect(rows).toEqual([title, title, title]);
});

test("a small header action is centered on the label", async ({ page }) => {
  await page.goto("/contained-list.html");
  const list = page.getByTestId("small-action");
  const middle = async (selector: string) => {
    const box = await list.locator(selector).boundingBox();
    if (!box) throw new Error(`no ${selector}`);
    return box.y + box.height / 2;
  };
  expect(await middle(".bx--btn")).toBe(
    await middle(".bx--contained-list__label"),
  );
});
