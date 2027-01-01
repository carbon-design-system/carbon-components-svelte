import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

async function edges(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box");
  return { left: box.x, right: box.x + box.width };
}

test.describe("OverflowMenu at an edge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/overflow-menu-edge.html");
  });

  for (const name of ["Row actions", "Portal row actions"]) {
    test(`${name}: lines up with the button's end at the window edge`, async ({
      page,
    }) => {
      const button = page.getByRole("button", { name, exact: true });
      await button.click();
      const menu = page.getByRole("menu", { name, exact: true });
      await expect(menu).toBeVisible();

      const [buttonBox, menuBox] = await Promise.all([
        edges(button),
        edges(menu),
      ]);
      const width = await page.evaluate(
        () => document.documentElement.clientWidth,
      );
      expect(menuBox.right).toBe(buttonBox.right);
      expect(menuBox.left).toBeGreaterThanOrEqual(0);
      expect(menuBox.right).toBeLessThanOrEqual(width);
    });
  }

  // Before, the clipped menu moved to a portal and ran past the card.
  test("flips inside a box that clips it instead of moving to a portal", async ({
    page,
  }) => {
    const card = page.getByTestId("card");
    const button = card.getByRole("button", { name: "Card actions" });
    await button.click();
    const menu = card.getByRole("menu", { name: "Card actions" });
    await expect(menu).toBeVisible();

    const [buttonBox, menuBox] = await Promise.all([
      edges(button),
      edges(menu),
    ]);
    expect(menuBox.right).toBe(buttonBox.right);
  });

  for (const [name, side] of [
    ["Centered actions", "left"],
    ["Centered flipped actions", "right"],
  ] as const) {
    test(`${name}: keeps its alignment when it fits`, async ({ page }) => {
      const button = page.getByRole("button", { name, exact: true });
      await button.click();
      const menu = page.getByRole("menu", { name, exact: true });
      await expect(menu).toBeVisible();

      const [buttonBox, menuBox] = await Promise.all([
        edges(button),
        edges(menu),
      ]);
      expect(menuBox[side]).toBe(buttonBox[side]);
    });
  }

  for (const [name, side] of [
    ["Beside actions", "left"],
    ["Beside flipped actions", "right"],
  ] as const) {
    test(`${name}: opens at a button at a fraction of a pixel`, async ({
      page,
    }) => {
      const button = page.getByRole("button", { name, exact: true });
      await button.click();
      const menu = page.getByRole("menu", { name, exact: true });
      await expect(menu).toBeVisible();

      const from = (await edges(button))[side];
      expect(Number.isInteger(from)).toBe(false);
      expect((await edges(menu))[side]).toBeCloseTo(from, 1);
    });

    test(`${name}: follows a button that moves`, async ({ page }) => {
      const button = page.getByRole("button", { name, exact: true });
      await button.click();
      const menu = page.getByRole("menu", { name, exact: true });
      await expect(menu).toBeVisible();

      const before = (await edges(button))[side];
      await page.getByTestId("neighbor").evaluate((node) => {
        node.style.inlineSize = "125px";
      });
      const after = (await edges(button))[side];
      expect(after).toBeGreaterThan(before + 2);
      await expect
        .poll(async () => (await edges(menu))[side])
        .toBeCloseTo(after, 1);
    });
  }

  for (const dir of ["ltr", "rtl"] as const) {
    test(`opens at the button in a box that has scrolled (${dir})`, async ({
      page,
    }) => {
      await setDirection(page, dir);
      const name = "Scrolled actions";
      const button = page.getByRole("button", { name, exact: true });
      await button.evaluate((node) =>
        node.scrollIntoView({ block: "center", inline: "center" }),
      );
      await button.click();
      const menu = page.getByRole("menu", { name, exact: true });
      await expect(menu).toBeVisible();

      const [from, to] = await Promise.all([
        button.boundingBox(),
        menu.boundingBox(),
      ]);
      if (!from || !to) throw new Error("no box");
      expect(to.y).toBeCloseTo(from.y + from.height, 0);
      const [start, end] =
        dir === "ltr" ? [from.x, to.x] : [from.x + from.width, to.x + to.width];
      expect(end).toBeCloseTo(start, 0);
    });
  }
});
