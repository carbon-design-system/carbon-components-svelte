import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const canvas = (page: Page) => page.getByTestId("canvas");
const label = (page: Page, name: string) =>
  page.getByTestId(name).locator(".bx--presence-cursor__label");

/** Moves the person's cursor, and waits until it is there. */
async function moveTo(page: Page, x: number, y: number) {
  await canvas(page).click({ position: { x, y } });
  await expect
    .poll(async () => {
      const arrow = await page
        .getByTestId("person")
        .locator(".bx--presence-cursor__arrow")
        .boundingBox();
      const box = await canvas(page).boundingBox();
      if (!arrow || !box) return null;
      return [Math.round(arrow.x - box.x), Math.round(arrow.y - box.y)].join();
    })
    .toBe(`${x},${y}`);
}

/** The label's box, from the corner of the canvas. */
async function labelBox(page: Page, name: string) {
  const box = await label(page, name).boundingBox();
  const area = await canvas(page).boundingBox();
  if (!box || !area) throw new Error("no box");
  return {
    left: box.x - area.x,
    top: box.y - area.y,
    width: box.width,
    height: box.height,
  };
}

test.describe("presence cursor", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/presence-cursor.html");
      await expect(label(page, "person")).toBeVisible();
    });

    testAxeInThemes();
  });

  for (const query of ["", "rtl"]) {
    test(`the label turns at the edges${query && " in right to left"}`, async ({
      page,
    }) => {
      await page.goto(`/presence-cursor.html?${query}`);
      await expect(label(page, "person")).toBeVisible();
      await moveTo(page, 100, 50);
      expect(await labelBox(page, "person")).toMatchObject({
        left: 112,
        top: 63,
      });

      await moveTo(page, 590, 290);
      const { left, top, width, height } = await labelBox(page, "person");
      expect(Math.round(left + width)).toBe(588);
      expect(Math.round(top + height)).toBe(286);
    });
  }

  test("the label turns in a canvas that was hidden", async ({ page }) => {
    await page.goto("/presence-cursor.html?hidden");
    await page.getByRole("button", { name: "Show" }).click();
    await expect(page.getByTestId("edge")).toHaveClass(
      /presence-cursor--before/,
    );
  });

  test("a long label cuts the activity and keeps the name", async ({
    page,
  }) => {
    await page.goto("/presence-cursor.html");
    await expect(label(page, "long")).toBeVisible();
    expect((await labelBox(page, "long")).width).toBe(256);
    const cut = (part: string) =>
      label(page, "long")
        .locator(`.bx--presence-cursor__${part}`)
        .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(await cut("activity")).toBe(true);
    expect(await cut("name")).toBe(false);
  });

  test("what lies below can be clicked", async ({ page }) => {
    await page.goto("/presence-cursor.html");
    await expect(label(page, "agent")).toBeVisible();
    await page.mouse.click(0, 0);
    const box = await label(page, "agent").boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.click(box.x + 20, box.y + 12);
    await expect(page.getByRole("button")).toHaveText("1");
  });

  test("glides, and jumps with reduced motion", async ({ page }) => {
    const transition = () =>
      page
        .getByTestId("person")
        .evaluate((el) => getComputedStyle(el).transitionDuration);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/presence-cursor.html");
    await expect(label(page, "person")).toBeVisible();
    expect(await transition()).toBe("0.11s");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await transition()).toBe("0s");
  });
});
