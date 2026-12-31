import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const count = (page: Page) =>
  page.getByRole("button", { name: /changes? not saved/ });

const MENU = ".bx--list-box__menu";

/** What the bar covers of the element that has focus, in pixels. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector(".bx--save-bar") as HTMLElement;
    const field = document.activeElement as HTMLElement;
    if (bar.contains(field) || field === document.body) return null;
    const box = field.getBoundingClientRect();
    return {
      name: field.closest(".bx--form-item")?.textContent?.trim().slice(0, 20),
      under: Math.max(
        0,
        Math.round(box.bottom - bar.getBoundingClientRect().top),
      ),
      above: Math.max(0, Math.round(-box.top)),
    };
  });

/** Press Tab until focus leaves the form, and list each field covered. */
const tabThrough = async (page: Page, key: string, steps: number) => {
  const faults: unknown[] = [];
  let fields = 0;
  const step = async (left: number): Promise<void> => {
    if (left === 0) return;
    await page.keyboard.press(key);
    // The bar moves the page a frame after the browser has.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    const at = await covered(page);
    if (at) fields += 1;
    // Safari itself leaves up to 12px of a field above the window.
    if (at && (at.under > 0 || at.above > 12)) faults.push(at);
    await step(left - 1);
  };
  await step(steps);
  return { faults, fields };
};

test.describe("save bar", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/save-bar.html?changed");
      await count(page).click();
      await expect(page.getByRole("list", { name: "Changes" })).toBeVisible();
    });

    testAxeInThemes();
  });

  test("nothing moves when the bar appears and goes", async ({ page }) => {
    const places = () =>
      page.evaluate(() => [
        document.documentElement.scrollHeight,
        document.querySelector(".bx--save-bar")?.getBoundingClientRect().height,
        ...[...document.querySelectorAll("label, input, select")].map((node) =>
          Math.round(node.getBoundingClientRect().top + window.scrollY),
        ),
      ]);
    for (const width of [800, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/save-bar.html");
      const zone = page.getByLabel("Time zone");
      await expect(zone).toBeVisible();
      await expect(count(page)).toHaveCount(0);
      const before = await places();
      await zone.selectOption("est");
      await expect(count(page)).toBeVisible();
      expect(await places(), `changed at ${width}`).toEqual(before);
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.locator(".bx--save-bar__summary")).toHaveText("Saved");
      expect(await places(), `saved at ${width}`).toEqual(before);
    }
  });

  for (const open of [false, true]) {
    test(`Tab never ends under the bar${open ? " with its list open" : ""}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 640 });
      await page.goto("/save-bar.html?changed&long");
      await expect(count(page)).toBeVisible();
      if (open) await count(page).click();
      await page.getByRole("textbox", { name: "Name" }).focus();

      const forward = await tabThrough(page, "Tab", 31);
      expect(forward.faults).toEqual([]);
      expect(forward.fields).toBeGreaterThan(24);

      await page.getByRole("textbox", { name: "Field 24" }).focus();
      const back = await tabThrough(page, "Shift+Tab", 28);
      expect(back.faults).toEqual([]);
      expect(back.fields).toBeGreaterThan(24);
    });
  }

  test("the first field with an error is above the bar after Save", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 480 });
    await page.goto("/save-bar.html?changed&long");
    await page.getByRole("textbox", { name: "Name" }).fill("");
    await count(page).click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
    expect(await covered(page)).toMatchObject({ under: 0, above: 0 });
    await expect(page.getByText("Enter a name.")).toBeVisible();
  });

  test("a field that brings the bar up stays above it", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 640 });
    await page.goto("/save-bar.html?long");
    const field = page.getByRole("textbox", { name: "Field 6", exact: true });
    await field.focus();
    // Down to the last line of the window, where the bar will be.
    await field.evaluate((node) => {
      const { bottom } = node.getBoundingClientRect();
      window.scrollBy(0, bottom - window.innerHeight);
    });
    await page.keyboard.type("a");
    await expect(count(page)).toBeVisible();
    await expect.poll(async () => (await covered(page))?.under).toBe(0);
  });

  for (const last of ["dropdown", "date"]) {
    for (const row of ["", "&row"]) {
      test(`the open menu of a ${last} is above the bar${row && ", in a row"}`, async ({
        page,
      }) => {
        // Room for the menu below the bar.
        await page.setViewportSize({ width: 704, height: 1200 });
        await page.goto(`/save-bar.html?changed&last=${last}${row}`);
        const field =
          last === "date"
            ? page.getByRole("textbox", { name: "Last" })
            : page.getByRole("combobox", { name: "Last" });
        await field.click();
        const menu =
          last === "date" ? ".bx--date-picker__calendar--open" : MENU;
        await expect(page.locator(menu)).toBeVisible();

        // Every 8px of the menu that is in the window.
        const under = () =>
          page.evaluate((selector) => {
            const menu = document.querySelector(selector) as HTMLElement;
            const bar = document.querySelector(".bx--save-bar") as HTMLElement;
            const box = menu.getBoundingClientRect();
            const top = bar.getBoundingClientRect().top;
            const end = Math.min(box.bottom, window.innerHeight);
            let shared = 0;
            let covered = 0;
            for (let y = box.top + 4; y < end - 2; y += 8) {
              const hit = document.elementFromPoint(box.left + 40, y);
              if (y > top) shared += 1;
              if (!menu.contains(hit)) covered += 1;
            }
            return { shared: shared > 0, covered };
          }, menu);
        expect(await under()).toEqual({ shared: true, covered: 0 });
      });
    }
  }

  test("a row that only has the focus goes under the bar", async ({ page }) => {
    await page.setViewportSize({ width: 704, height: 640 });
    await page.goto("/save-bar.html?changed&long&last=dropdown&row");
    const field = page.getByRole("combobox", { name: "Last" });
    await field.focus();
    const hit = await field.evaluate((node) => {
      const bar = document.querySelector(".bx--save-bar") as HTMLElement;
      const box = node.getBoundingClientRect();
      window.scrollBy(0, box.top - bar.getBoundingClientRect().top - 4);
      const { left, top } = node.getBoundingClientRect();
      return !!document
        .elementFromPoint(left + 40, top + 10)
        ?.closest(".bx--save-bar");
    });
    await expect(field).toBeFocused();
    expect(hit).toBe(true);
  });

  test("the words of the buttons stay whole in a narrow bar", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 256, height: 640 });
    await page.goto("/save-bar.html?changed");
    const discard = page.getByRole("button", { name: "Discard" });
    await expect(discard).toBeVisible();
    expect(
      await discard.evaluate((node) => node.getBoundingClientRect().height),
    ).toBe(48);
  });

  test("a long list of changes scrolls in at most 16rem", async ({ page }) => {
    await page.goto("/save-bar.html?changed&long");
    const names = Array.from({ length: 8 }, (_, i) => `Field ${i + 1}`);
    for (const name of names)
      await page.getByRole("textbox", { name, exact: true }).fill("x");
    await expect(count(page)).toHaveText("12 changes not saved");
    await count(page).click();
    const box = await page.getByRole("list", { name: "Changes" }).boundingBox();
    expect(box?.height).toBe(256);
    const last = page.getByRole("button", { name: "Undo Field 8" });
    await last.focus();
    await expect(last).toBeInViewport();
  });
});
