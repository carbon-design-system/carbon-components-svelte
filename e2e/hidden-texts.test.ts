import { expect, test } from "./helpers/host";

test("the hidden texts of a field don't widen the page around a scroll box", async ({
  page,
}) => {
  await page.goto("/hidden-texts.html");
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(overflow).toBe(0);
});

test("a UserAvatar stays under a sticky bar without a z-index", async ({
  page,
}) => {
  await page.goto("/hidden-texts.html");
  const top = await page.evaluate(() => {
    const bar = document.createElement("div");
    bar.id = "bar";
    bar.style.cssText =
      "position: sticky; top: 0; height: 100vh; margin-bottom: -100vh";
    document.body.prepend(bar);
    const avatar = document.querySelector(".bx--user-avatar");
    avatar?.scrollIntoView();
    const box = avatar?.getBoundingClientRect() ?? new DOMRect();
    return document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    )?.id;
  });
  expect(top).toBe("bar");
});
