import { expect, test } from "statius/test";
import { nextFrames } from "./helpers/timers";

// A set measured before IBM Plex loads must measure again once it has:
// the font changes each tag's width but not the set's.
test("counts the overflow again once the web font loads", async ({ page }) => {
  await page.route(/s81c\.com/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.goto("/tag-set-font.html");
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.fonts].some(
            (font) =>
              font.family.includes("IBM Plex Sans") && font.status === "loaded",
          ),
        ),
      { timeout: 10_000 },
    )
    .toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("button", { name: "Mount late set" }).click();
  const overflow = (testId: string) =>
    page.getByTestId(testId).getByRole("button");
  await expect(overflow("late").first()).toBeVisible();

  await expect
    .poll(() => overflow("early").first().textContent())
    .toBe(await overflow("late").first().textContent());
});

test("the overflow counter stays in the set at every width", async ({
  page,
}) => {
  await page.goto("/tag-set-font.html");
  await page.evaluate(() => document.fonts.ready);
  const set = page.getByTestId("early");
  await expect(set.getByRole("button").first()).toBeVisible();
  for (const width of [140, 200, 260, 320, 380, 440]) {
    await set.evaluate((node, inlineSize) => {
      (node as HTMLElement).style.inlineSize = `${inlineSize}px`;
    }, width);
    await nextFrames(page);
    const end = await set.evaluate((node) => {
      const counter = node.querySelector(".bx--tag-set-overflow");
      const edge = node.getBoundingClientRect().right;
      return (counter?.getBoundingClientRect().right ?? 0) - edge;
    });
    expect.soft(end, `${width}px`).toBeLessThanOrEqual(0.5);
  }
});
