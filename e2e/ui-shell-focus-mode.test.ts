import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

type Box = { top: number; bottom: number; left: number; right: number };

function box(page: Page, selector: string): Promise<Box> {
  return page
    .locator(selector)
    .first()
    .evaluate((node) => {
      const { top, bottom, left, right } = node.getBoundingClientRect();
      return { top, bottom, left, right };
    });
}

const HEADER = "header.bx--header";
const NAV = "nav.bx--side-nav";
const MAIN = "main.bx--content";

async function open(page: Page, flags = "") {
  await page.goto(`/ui-shell-focus-mode.html?${flags}`);
  await page.evaluate(() => document.fonts.ready);
}

/** The toggle's `mod+.`, as the platform spells it. */
async function pressShortcut(page: Page) {
  const keys = await page
    .getByRole("button", { name: "Focus mode", exact: true })
    .getAttribute("aria-keyshortcuts");
  await page.keyboard.press(keys ?? "");
}

/** Wait until the header and side nav are off-screen. */
async function expectHidden(page: Page) {
  await expect.poll(async () => (await box(page, HEADER)).bottom).toBe(0);
  await expect.poll(async () => (await box(page, NAV)).right).toBe(0);
}

/** Wait until the header and side nav are back in place. */
async function expectPeeked(page: Page) {
  await expect.poll(async () => (await box(page, HEADER)).top).toBe(0);
  await expect.poll(async () => (await box(page, NAV)).left).toBe(0);
}

test.describe("UI Shell focus mode", () => {
  test("turns on from the toggle and off from its shortcut, moving the content once each way", async ({
    page,
  }) => {
    await open(page);
    const toggle = page.getByRole("button", {
      name: "Focus mode",
      exact: true,
    });
    expect(await box(page, MAIN)).toMatchObject({ top: 48, left: 256 });

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // A click leaves the toggle focused but not `:focus-visible`, so the
    // header leaves from under the pointer.
    await expectHidden(page);
    expect(await box(page, MAIN)).toMatchObject({ top: 0, left: 0 });
    // Moved, not hidden: Tab still reaches it.
    const nav = page.locator(NAV);
    await expect(nav).not.toHaveAttribute("aria-hidden", "true");
    expect(
      await nav.evaluate((node) => getComputedStyle(node).visibility),
    ).toBe("visible");

    // The toggle is off-screen, and its shortcut still works.
    await pressShortcut(page);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(await box(page, MAIN)).toMatchObject({ top: 48, left: 256 });
  });

  test("peeks from the top and inline-start edges over the content without moving it", async ({
    page,
  }) => {
    await open(page, "on");
    await expectHidden(page);
    const before = await box(page, "[data-testid=paragraph]");
    await page.evaluate(() => {
      const shifts: number[] = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          shifts.push((entry as PerformanceEntry & { value: number }).value);
        }
      }).observe({ type: "layout-shift" });
      Object.assign(window, { shifts });
    });

    await page.mouse.move(640, 2);
    await expectPeeked(page);
    expect(await box(page, "[data-testid=paragraph]")).toEqual(before);

    // Off the shell, it hides after the grace period.
    await page.mouse.move(640, 500);
    await expectHidden(page);

    await page.mouse.move(2, 400);
    await expectPeeked(page);
    expect(await box(page, "[data-testid=paragraph]")).toEqual(before);
    expect(
      await page.evaluate(
        () => (window as unknown as { shifts: number[] }).shifts,
      ),
    ).toEqual([]);
  });

  test("peeks the header from the skip link and the nav from its links, and hides once focus leaves", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit's Tab skips links");
    await open(page, "on");
    await expectHidden(page);
    const header = page.locator(HEADER);

    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(header).toHaveClass(/bx--header--peek/);
    await expect
      .poll(async () => (await box(page, "a.bx--skip-to-content")).bottom)
      .toBeGreaterThan(0);

    const overview = page.getByRole("link", { name: "Overview" });
    for (
      let i = 0;
      i < 4 &&
      !(await overview.evaluate((node) => node === document.activeElement));
      i++
    ) {
      await page.keyboard.press("Tab");
    }
    await expect(overview).toBeFocused();
    await expectPeeked(page);

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("content-button")).toBeFocused();
    await expect(header).not.toHaveClass(/bx--header--peek/);
    await expectHidden(page);
  });

  test(
    "focus in the header peeks it, and focus leaving hides it",
    {
      tag: "@webkit",
    },
    async ({ page }) => {
      await open(page, "on");
      await expectHidden(page);
      const header = page.locator(HEADER);

      // Tab, as a keyboard user reaches the button: WebKit doesn't match
      // `:focus-visible` for a script's `focus()` before any key press. Tab
      // order differs by platform, so press until it arrives.
      const toggle = page.getByRole("button", {
        name: "Focus mode",
        exact: true,
      });
      for (let i = 0; i < 4; i++) {
        if (await toggle.evaluate((node) => node === document.activeElement)) {
          break;
        }
        await page.keyboard.press("Tab");
      }
      await expect(toggle).toBeFocused();
      await expect(header).toHaveClass(/bx--header--peek/);
      await expect(page.locator(NAV)).toHaveClass(/bx--side-nav--peek/);

      await page.getByTestId("content-button").focus();
      await expect(header).not.toHaveClass(/bx--header--peek/);
      await expectHidden(page);
    },
  );

  test("Escape from the content ends focus mode and leaves focus in place", async ({
    page,
  }) => {
    await open(page, "on");
    const button = page.getByTestId("content-button");
    await button.focus();

    await page.keyboard.press("Escape");
    await expect(page.locator(HEADER)).not.toHaveClass(
      /bx--header--focus-mode/,
    );
    await expect(button).toBeFocused();
    expect(await box(page, MAIN)).toMatchObject({ top: 48, left: 256 });
  });

  test("sticks a stacked bar at the top, where a peek covers it without moving it", async ({
    page,
  }) => {
    await open(page, "on");
    const pageHeader = page.getByTestId("page-header");
    const height = await pageHeader.evaluate(
      (node) => node.getBoundingClientRect().height,
    );
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.style.getPropertyValue(
            "--ccs-sticky-offset",
          ),
        ),
      )
      .toBe(`${height}px`);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect
      .poll(async () => (await box(page, "[data-testid=page-header]")).top)
      .toBe(0);

    await page.mouse.move(640, 2);
    await expectPeeked(page);
    expect((await box(page, "[data-testid=page-header]")).top).toBe(0);

    await page.mouse.move(640, 500);
    await expectHidden(page);
    await page.keyboard.press("Escape");
    await expect
      .poll(async () => (await box(page, "[data-testid=page-header]")).top)
      .toBe(48);
  });

  test("fades instead of sliding under reduced motion", async ({ page }) => {
    /** The header's running transitions: property, duration and delay. */
    const transitions = () =>
      page.locator(HEADER).evaluate((node) =>
        node.getAnimations().map((animation) => {
          const { duration, delay } = animation.effect?.getTiming() ?? {};
          return [
            (animation as CSSTransition).transitionProperty,
            duration,
            delay,
          ];
        }),
      );

    await open(page);
    await page.getByRole("button", { name: "Focus mode", exact: true }).click();
    expect(await transitions()).toEqual([["translate", 240, 0]]);
    await pressShortcut(page);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Focus mode", exact: true }).click();
    // Nothing moves while it shows: the jump waits out the fade.
    expect(await transitions()).toEqual(
      expect.arrayContaining([
        ["opacity", 110, 0],
        ["translate", 0, 110],
      ]),
    );
    await expectHidden(page);
    expect(
      await page
        .locator(HEADER)
        .evaluate((node) => getComputedStyle(node).opacity),
    ).toBe("0");
  });

  test("puts the exit button exactly where the toggle was", async ({
    page,
  }) => {
    await open(page);
    const toggle = page.getByRole("button", {
      name: "Focus mode",
      exact: true,
    });
    const before = await toggle.boundingBox();
    await toggle.click();

    const exit = page.getByRole("button", { name: "Exit focus mode" });
    await expectHidden(page);
    expect(await exit.boundingBox()).toEqual(before);

    // The pointer still rests there: the button ends focus mode in place.
    await exit.click();
    await expect(exit).toHaveCount(0);
    expect(await box(page, MAIN)).toMatchObject({ top: 48, left: 256 });
  });

  test("closes the open menu, then the peek, then focus mode, one Escape each", async ({
    page,
  }) => {
    await open(page, "on");
    await page.mouse.move(640, 2);
    await expectPeeked(page);
    const account = page.getByRole("button", { name: "Account" });
    await account.click();
    await expect(account).toHaveAttribute("aria-expanded", "true");

    // Off the shell for longer than the grace period, the menu keeps it.
    await page.mouse.move(640, 500);
    await page.waitForTimeout(500);
    await expectPeeked(page);

    const header = page.locator(HEADER);
    await page.keyboard.press("Escape");
    await expect(account).toHaveAttribute("aria-expanded", "false");
    await expect(header).toHaveClass(/bx--header--peek/);
    await page.keyboard.press("Escape");
    await expect(header).not.toHaveClass(/bx--header--peek/);
    await expect(header).toHaveClass(/bx--header--focus-mode/);
    await page.keyboard.press("Escape");
    await expect(header).not.toHaveClass(/bx--header--focus-mode/);
  });

  // The server renders focus mode, and the side nav without the classes it
  // gets from measuring the window. Content lays out the same either way.
  test("lays the content out as the server renders it", async ({ page }) => {
    await open(page, "on");
    const mounted = await box(page, MAIN);
    await page.locator(NAV).evaluate((node) => {
      node.classList.remove(
        "bx--side-nav--expanded",
        "bx--side-nav--collapsed",
      );
    });
    expect(await box(page, MAIN)).toEqual(mounted);
  });
});
