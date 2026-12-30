import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";
import { nextFrames } from "./helpers/timers";

const bar = (page: Page) => page.getByRole("toolbar", { name: "Formatting" });
const more = (page: Page) => bar(page).getByRole("button", { name: "More" });
const names = (page: Page) =>
  bar(page)
    .locator(".bx--action-bar__button")
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => node.checkVisibility())
        .map(
          (node) =>
            node.querySelector(".bx--assistive-text")?.firstChild
              ?.textContent ?? node.textContent?.trim(),
        ),
    );

/** Resize the bar and wait for the layout to settle. */
async function resize(page: Page, width: number, selector = "#basic") {
  await page.locator(selector).evaluate((node, value) => {
    node.style.width = `${value}px`;
  }, width);
  await nextFrames(page);
}

test.describe("ActionBar", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/action-bar.html");
    await expect(bar(page)).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has none with the menu open, narrow, in Gray 100", async ({ page }) => {
    await page.goto("/action-bar.html");
    await page.evaluate(() =>
      document.documentElement.classList.add("bx--g100"),
    );
    await resize(page, 260);
    await more(page).click();
    await expect(page.getByRole("menu")).toBeVisible();
    // The menu is portalled out of #app, so the page's own rules are off.
    await parity(page).toHold("axe", {
      disableRules: ["region", "landmark-one-main", "page-has-heading-one"],
    });
  });

  test("shows the tooltip with its shortcut", async ({ page }) => {
    await page.goto("/action-bar.html");
    await page.getByRole("button", { name: "Bold" }).hover();
    const tooltip = page
      .locator(".bx--tooltip--visible, .bx--assistive-text")
      .filter({ hasText: "Bold" });
    await expect(tooltip.first()).toBeVisible();
    await expect(tooltip.first()).toContainText(/Ctrl|⌘/);
  });

  test("collapses what does not fit into the menu, last first", async ({
    page,
  }) => {
    await page.goto("/action-bar.html");
    expect(await names(page)).toContain("Delete");
    await expect(more(page)).toHaveCount(0);

    await resize(page, 420);
    await expect(more(page)).toBeVisible();
    // Underline has the lowest priority, then the end of the row goes.
    expect(await names(page)).not.toContain("Underline");
    expect(await names(page)).toContain("Undo");
    // The pinned Save never goes.
    expect(await names(page)).toContain("Save");

    await resize(page, 640);
    await expect(more(page)).toHaveCount(0);
    expect(await names(page)).toContain("Underline");
  });

  test("runs a collapsed button from the menu, and returns focus", async ({
    page,
  }) => {
    await page.goto("/action-bar.html");
    await resize(page, 300);
    const trigger = more(page);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.getByRole("menuitem", { name: "Copy" }).click();
    await expect(page.getByTestId("clicks")).toHaveText("copy");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("closes the menu opened by the pointer with Escape", async ({
    page,
  }) => {
    await page.goto("/action-bar.html");
    await resize(page, 300);
    await more(page).click();
    await expect(page.getByRole("menu")).toBeVisible();
    // The trigger's tooltip is open from the hover; it must not take the key.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(more(page)).toBeFocused();
  });

  test("swaps Left and Right, and mirrors, under dir=rtl", async ({ page }) => {
    await page.goto("/action-bar.html");
    await page.evaluate(() =>
      document.documentElement.setAttribute("dir", "rtl"),
    );
    await resize(page, 300);
    const trigger = more(page);
    const toolbar = bar(page);
    const box = await toolbar.boundingBox();
    const moreBox = await trigger.boundingBox();
    // The trigger sits at the inline end, which is the left in RTL.
    if (!box || !moreBox) throw new Error("the bar has no box");
    expect(moreBox.x - box.x).toBeLessThan(2);

    await page.getByRole("button", { name: "Undo" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("button", { name: "Redo" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  });

  test("shows a pressed button without color in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/action-bar.html");
    const pressed = page.getByRole("radio", { name: "Align left" });
    const plain = page.getByRole("radio", { name: "Align center" });
    const paint = (node: ReturnType<Page["locator"]>) =>
      node.evaluate((el) => {
        const style = getComputedStyle(el);
        return `${style.backgroundColor}|${style.color}`;
      });
    expect(await paint(pressed)).not.toBe(await paint(plain));
  });

  test("a badge stands in the corner of its button, in every size", async ({
    page,
  }) => {
    await page.goto("/action-bar-badge.html");
    for (const button of await page.getByRole("button").all()) {
      const corner = await button.evaluate((el) => {
        const badge = el.nextElementSibling?.querySelector(
          ".bx--badge-indicator",
        );
        if (!badge) return null;
        const outer = el.getBoundingClientRect();
        const inner = badge.getBoundingClientRect();
        return { top: inner.top - outer.top, end: outer.right - inner.right };
      });
      if (!corner) continue;
      expect(corner.top).toBeGreaterThanOrEqual(0);
      expect(corner.top).toBeLessThanOrEqual(8);
      expect(corner.end).toBeGreaterThanOrEqual(0);
      expect(corner.end).toBeLessThanOrEqual(8);
    }
  });

  test("a long count covers none of the icon in a large bar", async ({
    page,
  }) => {
    await page.goto("/action-bar-badge.html");
    const count = await page
      .locator(".bx--badge-indicator", { hasText: "99+" })
      .boundingBox();
    const icon = await page
      .getByRole("button", { name: "Changes, 120 files" })
      .locator("svg")
      .boundingBox();
    if (!count || !icon) throw new Error("no box");
    expect(count.y + count.height).toBeLessThanOrEqual(icon.y);
  });

  test("a button that collapses into the menu leaves no badge behind", async ({
    page,
  }) => {
    await page.goto("/action-bar-badge.html");
    const bar = page.getByTestId("lg");
    await expect(bar.locator(".bx--badge-indicator")).toHaveCount(2);
    await bar.evaluate((el) => {
      el.style.width = "50px";
    });
    await expect(bar.getByRole("button", { name: "More" })).toBeVisible();
    await expect(bar.locator(".bx--badge-indicator")).toHaveCount(0);
  });

  test("keeps the keys of a nested field and dropdown", async ({ page }) => {
    await page.goto("/action-bar-fields.html");
    await page.getByRole("button", { name: "Add row" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("combobox")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("searchbox", { name: "Find" })).toBeFocused();
    await page.keyboard.type("abc");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("searchbox", { name: "Find" })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("searchbox", { name: "Find" })).toBeFocused();
    // At the start of the text, Left leaves the field.
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("combobox")).toBeFocused();
    // The bar is one tab stop, so Tab skips the buttons on either side.
    await page.keyboard.press("Tab");
    await expect(page.locator("#after")).toBeFocused();
    // And Shift+Tab comes back to the item that was last in focus.
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("combobox")).toBeFocused();
  });

  test("a vertical bar moves with Up and Down and collapses to its height", async ({
    page,
  }) => {
    await page.goto("/action-bar-vertical.html");
    const tools = page.getByRole("toolbar", { name: "Tools", exact: true });
    await expect(tools).toHaveAttribute("aria-orientation", "vertical");
    // A column is as wide as its buttons, not as wide as the page.
    expect((await tools.boundingBox())?.width).toBeLessThanOrEqual(48);
    await expect(tools.getByRole("button", { name: "More" })).toBeVisible();
    await tools.getByRole("button", { name: "Add" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tools.getByRole("button", { name: "Add" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(tools.getByRole("button", { name: "Copy" })).toBeFocused();
  });

  test("accounts for every button of forty as the bar resizes", async ({
    page,
  }) => {
    await page.goto("/action-bar-many.html");
    const many = page.getByRole("toolbar", { name: "Many tools" });
    for (const width of [1400, 700, 300, 700, 1400]) {
      await resize(page, width, "#many");
      const shown = await many
        .locator(".bx--action-bar__button")
        .evaluateAll(
          (nodes) => nodes.filter((node) => node.checkVisibility()).length,
        );
      const trigger = many.getByRole("button", { name: "More" });
      if (shown === 40) {
        await expect(trigger).toHaveCount(0);
        continue;
      }
      await trigger.click();
      await expect(
        page.locator('[role="menu"] [role^="menuitem"]'),
      ).toHaveCount(40 - shown);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
    }
  });

  test("forces about one layout per frame while forty buttons resize", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "reads Chromium's layout counters");
    await page.goto("/action-bar-many.html");
    await expect(page.getByRole("toolbar")).toBeVisible();
    const session = await page.context().newCDPSession(page);
    await session.send("Performance.enable");
    const layouts = async () => {
      const { metrics } = await session.send("Performance.getMetrics");
      return (
        metrics.find((metric) => metric.name === "LayoutCount")?.value ?? 0
      );
    };
    const frames = 120;
    const before = await layouts();
    await page.evaluate(
      (count) =>
        new Promise<void>((resolve) => {
          const node = document.querySelector<HTMLElement>("#many");
          let frame = 0;
          const step = () => {
            if (node) node.style.width = `${1400 - frame * 9}px`;
            frame += 1;
            if (frame < count) requestAnimationFrame(step);
            else resolve();
          };
          requestAnimationFrame(step);
        }),
      frames,
    );
    // Writing the width is one layout a frame, and a collapse the observer
    // causes in the same frame is a second. Reading a size per button would
    // add forty a frame.
    expect(((await layouts()) - before) / frames).toBeLessThan(2.5);
  });
});
