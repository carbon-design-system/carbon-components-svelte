import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

type Box = { left: number; right: number };

const PARTS = {
  panel: ".bx--side-panel",
  handle: ".bx--side-panel__resize-handle",
  back: ".bx--side-panel__back",
  close: ".bx--side-panel__close",
  backIcon: ".bx--side-panel__back svg",
  closeIcon: ".bx--side-panel__close svg",
  title: ".bx--side-panel__title",
  field: ".bx--side-panel__body .bx--text-input",
  primary: ".bx--side-panel__actions .bx--btn--primary",
};

function setDirection(page: Page, dir: "rtl" | "ltr") {
  return page.evaluate((dir) => {
    document.documentElement.dir = dir;
  }, dir);
}

// Measure once the entrance animation has settled.
function boxes(page: Page) {
  return page.evaluate(async (parts) => {
    await document.fonts.ready;
    const panel = document.querySelector(parts.panel);
    await Promise.all(panel?.getAnimations().map((a) => a.finished) ?? []);
    const result: Record<string, Box> = {};
    for (const [name, selector] of Object.entries(parts)) {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      if (!rect) throw new Error(`no ${selector}`);
      result[name] = {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
      };
    }
    return result;
  }, PARTS);
}

test.describe("SidePanel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/side-panel.html");
    await expect(
      page.getByRole("dialog", { name: "Edit deployment" }),
    ).toBeVisible();
  });

  // `placement="end"` is the right edge in LTR and the left edge in RTL.
  // Every part sits as far from the left edge as it sat from the right.
  test("docks to the inline end and mirrors in RTL", async ({ page }) => {
    const viewportWidth = await page.evaluate(
      () => document.documentElement.clientWidth,
    );
    const ltr = await boxes(page);
    expect(ltr.panel.right).toBe(viewportWidth);
    // The close and back icons sit on the header's 16px padding. The
    // panel's border adds a pixel on the start side.
    expect(ltr.panel.right - ltr.closeIcon.right).toBe(16);
    expect(ltr.backIcon.left - ltr.panel.left).toBe(17);
    expect(
      Math.abs((ltr.handle.left + ltr.handle.right) / 2 - ltr.panel.left),
    ).toBeLessThanOrEqual(1);

    await setDirection(page, "rtl");
    const rtl = await boxes(page);
    // Within a pixel: half of the 479px inside the border rounds either way.
    for (const [name, box] of Object.entries(ltr)) {
      expect
        .soft(Math.abs(rtl[name].left - (viewportWidth - box.right)), name)
        .toBeLessThanOrEqual(1);
      expect
        .soft(Math.abs(rtl[name].right - (viewportWidth - box.left)), name)
        .toBeLessThanOrEqual(1);
    }

    // The back arrow points back, so it mirrors.
    const transform = await page.evaluate(
      () =>
        getComputedStyle(
          document.querySelector(".bx--side-panel__back svg") as Element,
        ).transform,
    );
    expect(transform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  });

  // The panel takes focus only as a fallback, so it draws no ring, as
  // the modal container does. Its buttons and fields keep theirs.
  test("draws no focus ring on the panel itself", async ({ page }) => {
    const panel = page.locator(PARTS.panel);
    await page.keyboard.press("Tab");
    await panel.focus();
    await expect(panel).toBeFocused();
    expect(
      await panel.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe("none");
  });

  // The free edge faces the page, so dragging it toward the page widens
  // the panel: leftward in LTR, rightward in RTL.
  test("drags the free edge toward the page in either direction", async ({
    page,
  }) => {
    const width = page.getByTestId("width");
    const handle = page.getByRole("separator", { name: "Resize side panel" });

    async function drag(dx: number) {
      await boxes(page);
      const box = await handle.boundingBox();
      if (!box) throw new Error("no handle");
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y, { steps: 4 });
      await page.mouse.up();
    }

    await drag(-100);
    await expect(width).toHaveText("580");

    await setDirection(page, "rtl");
    await drag(100);
    await expect(width).toHaveText("680");
    expect((await boxes(page)).panel.left).toBe(0);
  });

  // Under a UI Shell Header the panel starts below it; without one it
  // spans the full height. `--ccs-side-panel-top` overrides both.
  test("docks under the header, or at the top without one", async ({
    page,
  }) => {
    function edges() {
      return page.evaluate(async () => {
        const panel = document.querySelector(".bx--side-panel");
        await Promise.all(panel?.getAnimations().map((a) => a.finished) ?? []);
        const rect = panel?.getBoundingClientRect();
        return {
          top: Math.round(rect?.top ?? -1),
          bottom: Math.round(rect?.bottom ?? -1),
          viewport: document.documentElement.clientHeight,
        };
      });
    }
    function setTop(value: string) {
      return page.evaluate((value) => {
        document.documentElement.style.setProperty(
          "--ccs-side-panel-top",
          value,
        );
      }, value);
    }

    const bare = await edges();
    expect(bare.top).toBe(0);
    expect(bare.bottom).toBe(bare.viewport);
    await setTop("4rem");
    expect((await edges()).top).toBe(64);

    await page.goto("/side-panel.html?header");
    const header = await page.locator(".bx--header").boundingBox();
    const docked = await edges();
    expect(docked.top).toBe(header?.height);
    expect(docked.bottom).toBe(docked.viewport);
    await setTop("0px");
    expect((await edges()).top).toBe(0);
  });
});

test("SidePanel drops the close button's room with hideCloseButton", async ({
  page,
}) => {
  await page.goto("/side-panel.html?no-close");
  await expect(page.locator(".bx--side-panel__title")).toBeVisible();
  const sides = [];
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate((value) => {
      document.documentElement.dir = value;
    }, dir);
    sides.push(
      ...(await page.evaluate(() =>
        [
          ".bx--side-panel__label",
          ".bx--side-panel__title",
          ".bx--side-panel__subtitle",
        ].map((selector) => {
          const el = document.querySelector(selector) as Element;
          const { paddingLeft, paddingRight } = getComputedStyle(el);
          return [document.documentElement.dir, paddingLeft, paddingRight];
        }),
      )),
    );
  }
  expect(sides).toEqual([
    ["ltr", "0px", "0px"],
    ["ltr", "0px", "0px"],
    ["ltr", "0px", "0px"],
    ["rtl", "0px", "0px"],
    ["rtl", "0px", "0px"],
    ["rtl", "0px", "0px"],
  ]);
});

test("a small SidePanel stacks its footer buttons, primary first", async ({
  page,
}) => {
  await page.goto("/side-panel.html?size=sm");
  const footer = page.locator(".bx--side-panel__actions");
  const save = await footer.getByRole("button", { name: "Save" }).boundingBox();
  const cancel = await footer
    .getByRole("button", { name: "Cancel" })
    .boundingBox();
  const row = await footer.boundingBox();
  if (!save || !cancel || !row) throw new Error("the footer isn't rendered");
  expect([save.height, cancel.height]).toEqual([64, 64]);
  expect([save.width, cancel.width]).toEqual([row.width, row.width]);
  expect(cancel.y).toBe(save.y + save.height);
});
