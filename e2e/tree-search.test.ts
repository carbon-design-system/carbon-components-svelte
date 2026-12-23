import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const field = (page: Page) => page.getByRole("searchbox");
const current = (page: Page) =>
  page.locator(".bx--tree-node--current-match mark");

const scroller = (page: Page, mode: string) =>
  mode === "virtual" ? page.getByRole("tree") : page.getByTestId("scroller");

/** Whether the current match is inside the box that scrolls. */
async function expectInView(page: Page, mode: string) {
  await expect(current(page)).toHaveCount(1);
  await expect
    .poll(async () => {
      const box = await scroller(page, mode).boundingBox();
      const mark = await current(page).boundingBox();
      return (
        !!box &&
        !!mark &&
        mark.y >= box.y &&
        mark.y + mark.height <= box.y + box.height
      );
    })
    .toBe(true);
}

for (const mode of ["recursive", "virtual"]) {
  test(`each match comes into view, and the scroll position comes back (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-search.html?mode=${mode}`);
    const box = scroller(page, mode);
    await box.evaluate((el) => {
      el.scrollTop = 200;
    });
    await field(page).click();
    await page.keyboard.type("gateway");
    await expectInView(page, mode);
    await expect(field(page)).toBeFocused();
    for (let i = 0; i < 12; i++) {
      // eslint-disable-next-line no-await-in-loop -- one step at a time
      await page.getByRole("button", { name: "Next" }).click();
    }
    await expect(page.locator(".bx--tree-node--current-match")).toHaveAttribute(
      "data-tree-row-id",
      "gateway-12",
    );
    await expectInView(page, mode);
    await parity(page).toHold("axe", { include: "#app" });

    await field(page).fill("");
    await expect(current(page)).toHaveCount(0);
    await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBe(200);
  });
}

for (const query of ["", "&rtl=1"]) {
  test(`a match in the cut-off part of a name shows (${query || "ltr"})`, async ({
    page,
  }) => {
    await page.goto(`/tree-search.html?q=7f912${query}`);
    await page.evaluate(() => document.fonts.ready);
    const mark = current(page);
    await expect(mark).toHaveText("7f912");
    await expect
      .poll(() =>
        mark.evaluate((el) => {
          const name = el.closest(".bx--tree-node__label__text");
          if (!name) throw new Error("no name");
          const box = name.getBoundingClientRect();
          const { left, right } = el.getBoundingClientRect();
          return left >= box.left && right <= box.right + 0.5;
        }),
      )
      .toBe(true);
  });
}
