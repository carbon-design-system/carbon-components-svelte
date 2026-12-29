import { pixels } from "plautus";
import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

// A browser paints an element's outline below its positioned children and
// below what comes after it, so a bar, a divider or a pinned header can hide
// a side of a focus ring that computed styles report as whole.

const FOCUS = "rgb(255, 255, 255)";

/**
 * The sides of the 2px ring on `box`'s edge that something covers. The ring
 * is `outset` px outside the box, and starts below `after` if given.
 */
async function coveredSides(
  page: Page,
  box: Locator,
  { outset = 0, after = "" } = {},
) {
  const clip = await box.evaluate(
    (el, { outset, after }) => {
      el.scrollIntoView({ block: "center" });
      const rect = el.getBoundingClientRect();
      const above = after && el.querySelector(after);
      const x = Math.round(rect.left) - outset;
      const y = above
        ? Math.round(above.getBoundingClientRect().bottom)
        : Math.round(rect.top) - outset;
      return {
        x,
        y,
        width: Math.round(rect.right) + outset - x,
        height: Math.round(rect.bottom) + outset - y,
      };
    },
    { outset, after },
  );
  const image = await pixels(await page.screenshot({ clip }));
  const { width, height } = image;
  const strips = {
    top: [0, 0, width, 2],
    right: [width - 2, 0, width, height],
    bottom: [0, height - 2, width, height],
    left: [0, 0, 2, height],
  };
  return Object.entries(strips)
    .filter(([, [left, top, right, bottom]]) => {
      let ring = 0;
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          if (image.at(x, y) === FOCUS) ring++;
        }
      }
      return ring / ((right - left) * (bottom - top)) < 0.95;
    })
    .map(([side]) => side);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/focus-ring-cover.html");
  // The current page's bar and the ring are the same blue in the white theme.
  await setTheme(page, "g100");
});

const controls: [name: string, role: "button" | "link" | "menuitem" | "tab"][] =
  [
    ["Current link", "link"],
    ["Closed menu", "button"],
    ["Current item", "link"],
    ["Header item", "menuitem"],
    ["Across current", "button"],
    ["Down current", "button"],
    ["Save", "button"],
    ["Usage", "tab"],
    ["orders-nightly", "button"],
    ["Close notice", "button"],
  ];

for (const dir of ["ltr", "rtl"] as const) {
  test(`draws every side of a control's ring in ${dir}`, async ({ page }) => {
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    // A menu opens for its current page. Closed, it shows the bar itself.
    await page.getByRole("button", { name: "Closed menu" }).click();
    for (const [name, role] of controls) {
      const control = page.getByRole(role, { name, exact: true });
      await control.focus();
      expect.soft(await coveredSides(page, control), name).toEqual([]);
    }
  });
}

test("draws every side of a dismissible tab's ring", async ({ page }) => {
  const tab = page.getByRole("tab", { name: "Closable usage" });
  await tab.focus();
  const item = page.locator(".bx--tabs__nav-item", { has: tab });
  expect(await coveredSides(page, item)).toEqual([]);
});

test("draws every side of a sticky header table's ring", async ({ page }) => {
  const region = page
    .getByTestId("table")
    .locator(".bx--data-table_inner-container");
  await region.focus();
  expect(await coveredSides(page, region, { outset: 2 })).toEqual([]);
});

test("draws every side of a multi-line snippet's ring", async ({ page }) => {
  const snippet = page.getByTestId("snippet");
  const code = snippet.getByRole("textbox");
  await code.focus();
  expect(await coveredSides(page, snippet)).toEqual([]);

  // The numbers stay in place while the code scrolls under them.
  const lines = page.getByTestId("snippet-lines");
  await lines.getByRole("textbox").focus();
  expect.soft(await coveredSides(page, lines)).toEqual([]);

  // With a header or a preview, the ring goes around the code under it.
  const files = page.getByTestId("snippet-files");
  await files.getByRole("tabpanel").focus();
  expect
    .soft(await coveredSides(page, files, { after: ".bx--snippet__header" }))
    .toEqual([]);
  const preview = page.getByTestId("snippet-preview");
  await preview.getByRole("textbox").focus();
  expect
    .soft(
      await coveredSides(page, preview, {
        outset: -1,
        after: ".bx--snippet__preview",
      }),
    )
    .toEqual([]);

  // A click on the code draws no ring.
  await code.click();
  await expect(code).toBeFocused();
  await expect(code).toHaveCSS("outline-style", "none");
});

test("draws every side of a ComboBox's ring outside its field", async ({
  page,
}) => {
  await page.goto("/combobox.html");
  await setTheme(page, "g100");
  await page.evaluate(() => {
    document.body.style.padding = "1rem";
    document.documentElement.style.setProperty("--ccs-focus-offset", "2px");
  });
  const input = page.getByRole("combobox").first();
  await input.focus();
  expect(await coveredSides(page, input, { outset: 4 })).toEqual([]);
});
