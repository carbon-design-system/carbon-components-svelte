import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/**
 * Where the first and the last letter of each `text` on the page stand, and
 * whether the first one is inside the box that cuts it.
 */
const lettersOf = (page: Page, text: string) =>
  page.locator("#app").evaluate((app, text) => {
    const letters = [];
    const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const start = (node.textContent ?? "").indexOf(text);
      const parent = node.parentElement;
      if (start < 0 || !parent?.checkVisibility()) continue;
      const left = (index: number) => {
        const range = document.createRange();
        range.setStart(node, start + index);
        range.setEnd(node, start + index + 1);
        return range.getBoundingClientRect().left;
      };
      letters.push({
        first: left(0),
        last: left(text.length - 1),
        start: parent.getBoundingClientRect().left,
      });
    }
    return letters;
  }, text);

test("a number stands before its text in a right-to-left page @webkit", async ({
  page,
}) => {
  await page.goto("/rtl-numbers.html");
  await expect(page.getByRole("navigation")).toHaveCount(4);

  const latin = await lettersOf(page, "1 of 8 pods");
  expect(latin).toHaveLength(9);
  expect(latin.filter(({ first, last }) => first > last)).toEqual([]);

  for (const text of ["الملفات المفتوحة", "3 ملفات مفتوحة"]) {
    const arabic = await lettersOf(page, text);
    expect(arabic).toHaveLength(9);
    expect(arabic.filter(({ first, last }) => first < last)).toEqual([]);
  }
});

test("a long tag shows its start in a right-to-left page @webkit", async ({
  page,
}) => {
  await page.goto("/rtl-numbers.html");
  await expect(page.getByTestId("long")).toBeVisible();
  const letters = await lettersOf(page, "12 of 40 pods");
  expect(letters).toHaveLength(3);
  expect(letters.filter(({ first, start }) => first < start - 1)).toEqual([]);
  expect(letters.filter(({ first, last }) => first > last)).toEqual([]);
});

for (const dir of ["rtl", "ltr"]) {
  test(`an icon in the slot of a breadcrumb stands beside its text in ${dir} @webkit`, async ({
    page,
  }) => {
    await page.goto("/rtl-numbers.html");
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    const found = await page.getByTestId("slot-icon").evaluate((node) => {
      const [plain, link] = node.querySelectorAll("a");
      const icon = link.querySelector("svg")?.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(link);
      range.setStartAfter(link.querySelector("svg") as Element);
      const text = range.getBoundingClientRect();
      if (!icon) return null;
      return {
        offCenter: Math.abs(
          icon.top + icon.height / 2 - (text.top + text.height / 2),
        ),
        taller:
          link.getBoundingClientRect().height -
          plain.getBoundingClientRect().height,
        iconFirst:
          document.documentElement.dir === "rtl"
            ? icon.left >= text.right - 1
            : icon.right <= text.left + 1,
      };
    });
    expect(found?.offCenter).toBeLessThan(1);
    expect(found?.taller).toBeCloseTo(0, 1);
    expect(found?.iconFirst).toBe(true);
  });
}
