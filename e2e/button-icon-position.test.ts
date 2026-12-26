import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** Where the icon or spinner, the label and the keys are in each button. */
const layout = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll<HTMLElement>(".bx--btn[data-testid]")].map(
        (button) => {
          const text = [...button.childNodes].find(
            (node) =>
              node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
          );
          const range = document.createRange();
          range.selectNodeContents(text as Node);
          const [icon, label, keys] = [
            button.querySelector(
              ".bx--btn__loading, .bx--btn__icon, .bx--btn__icon-slot > svg",
            ) as Element,
            range,
            button.querySelector(".bx--kbd") as Element,
          ].map((part) => {
            const { left, right } = part.getBoundingClientRect();
            return { left, right };
          });
          return [button.dataset.testid as string, { icon, label, keys }];
        },
      ),
    ),
  );

test.describe("Button iconPosition", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/button-icon-position.html");
    await page.evaluate(() => document.fonts.ready);
  });

  for (const dir of ["ltr", "rtl"]) {
    test(`"start" puts the icon, the label and the keys in that order (${dir})`, async ({
      page,
    }) => {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      const buttons = Object.entries(await layout(page)).filter(
        ([id]) => !id.endsWith("-end"),
      );
      expect(buttons).toHaveLength(16);
      for (const [id, { icon, label, keys }] of buttons) {
        const [first, last] = dir === "ltr" ? [icon, keys] : [keys, icon];
        const gap = id.includes("ghost") ? 8 : 16;
        const [before, after] = dir === "ltr" ? [8, gap] : [gap, 8];
        expect.soft(label.left - first.right, id).toBeCloseTo(before, 0);
        expect.soft(last.left - label.right, id).toBeCloseTo(after, 0);
      }
    });
  }

  test("the spinner takes the place of the icon and nothing moves", async ({
    page,
  }) => {
    // The spinner turns, so its box changes with the angle; its center
    // doesn't.
    const read = async () =>
      Object.entries(await layout(page)).map(([id, { icon, label, keys }]) => ({
        id,
        icon: Math.round((icon.left + icon.right) / 2),
        label,
        keys,
      }));
    const before = await read();
    await page.getByTestId("load").click();
    await expect(page.locator(".bx--btn__loading")).toHaveCount(24);
    expect(await read()).toEqual(before);
  });

  test("an icon at the end is 8px from the keys on each kind", async ({
    page,
  }) => {
    const buttons = Object.entries(await layout(page)).filter(([id]) =>
      id.endsWith("-end"),
    );
    expect(buttons).toHaveLength(4);
    for (const [id, { icon, keys }] of buttons) {
      expect.soft(icon.left - keys.right, id).toBeCloseTo(8, 0);
    }
  });
});
