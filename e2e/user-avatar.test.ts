import { pixels } from "plautus";
import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const SIZES = ["sm", "md", "lg", "xl"] as const;

// The color at the middle column of a status dot, a third of the way down
// (the upper half, inside the 2px edge) and three fifths down (the lower
// half), read from a screenshot.
async function halves(page: Page, testId: string) {
  const dot = page
    .getByTestId(testId)
    .locator("xpath=..")
    .locator(".bx--user-avatar__status");
  const shot = await pixels(dot);
  const at = (part: number) =>
    shot.at(Math.floor(shot.width / 2), Math.floor(shot.height * part));
  return { upper: at(0.35), lower: at(0.6) };
}

test.describe("UserAvatar", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/user-avatar.html");
  });

  // Away and online both used solid fills, apart only by color (#5939).
  // Away is half filled, so its upper half differs from its lower half.
  for (const forcedColors of ["none", "active"] as const) {
    test(`draws away half filled and online solid, forced colors ${forcedColors}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors });
      for (const size of SIZES) {
        const away = await halves(page, `${size}-away`);
        expect.soft(away.upper, `${size} away`).not.toBe(away.lower);
        const online = await halves(page, `${size}-online`);
        expect.soft(online.upper, `${size} online`).toBe(online.lower);
      }
    });
  }

  // The offsets of the count, for a button's corner, hung it below the avatar.
  // One that grew from its middle covered the initials.
  for (const dir of ["ltr", "rtl"]) {
    test(`starts every count at one place on the avatar's edge, ${dir}`, async ({
      page,
    }) => {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      const places = await page
        .getByTestId("counts")
        .locator(".bx--user-avatar__badge-wrapper")
        .evaluateAll((wrappers) =>
          wrappers.map((wrapper) => {
            const circle = wrapper
              .querySelector(".bx--user-avatar")
              .getBoundingClientRect();
            const count = wrapper
              .querySelector(".bx--badge-indicator")
              .getBoundingClientRect();
            const isRtl = getComputedStyle(wrapper).direction === "rtl";
            const start = isRtl
              ? circle.right - count.right
              : count.left - circle.left;
            // The middle of a digit, from the middle of the avatar.
            const x = start + 8 - circle.width / 2;
            const y = count.y + 8 - (circle.y + circle.height / 2);
            return x > 0 && y > 0
              ? Math.round(Math.hypot(x, y) - circle.width / 2)
              : null;
          }),
        );
      expect(places).toEqual([0, 0]);
    });
  }
});
