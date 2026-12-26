import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

// A word in Nastaliq reaches 0.6em above and below the line it's on.
async function expectRoomInUrdu(page: Page, selector: string) {
  const label = page.locator(selector);
  await expect(label.first()).toBeVisible();

  const { english, urdu, room } = await label.evaluateAll((labels) => {
    const textTops = () =>
      labels.map((label) => {
        const range = document.createRange();
        const texts = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        range.selectNodeContents(texts.nextNode() ?? label);
        return Math.round(range.getBoundingClientRect().top);
      });
    const english = textTops();
    document.documentElement.lang = "ur";
    const urdu = textTops();
    const room = labels.map((label) => {
      const { fontSize, lineHeight } = getComputedStyle(label);
      const outside = label.clientHeight - Number.parseFloat(lineHeight);
      return outside / 2 / Number.parseFloat(fontSize);
    });
    return { english, urdu, room: Math.min(...room) };
  });

  expect(room).toBeGreaterThan(0.6);
  expect(urdu).toEqual(english);
}

test("an Urdu label isn't cut, and stays in place: Tag", async ({ page }) => {
  await page.goto("/tag.html");
  await expectRoomInUrdu(page, ".bx--tag__label");
});

test("an Urdu label isn't cut, and stays in place: Dropdown", async ({
  page,
}) => {
  await page.goto("/dropdown.html");
  await expectRoomInUrdu(page, ".bx--list-box__label");
});

test("an Urdu label isn't cut, and stays in place: ItemLabel", async ({
  page,
}) => {
  await page.goto("/item-label.html");
  await expectRoomInUrdu(
    page,
    ".bx--item-label--truncate :is(.bx--item-label__title, .bx--item-label__subtitle)",
  );
});
