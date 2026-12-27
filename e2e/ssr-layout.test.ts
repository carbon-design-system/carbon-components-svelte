import { expect, test } from "./helpers/host";

/**
 * Parts of a layout that settle once a component mounts (a class from its
 * children, a measured height, a computed position) render the same in
 * the server's markup. Each case measures the mounted component, puts it
 * back in its server state, and checks that nothing moved.
 */
const rect = (page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height].map(Math.round);
  });

test.beforeEach(async ({ page }) => {
  await page.goto("/ssr-layout.html");
});

test("a collapsed ExpandableTile is its collapsed height before it measures", async ({
  page,
}) => {
  const selector = "[data-testid=tile] .bx--tile--expandable";
  const mounted = await rect(page, selector);
  await page.locator(selector).evaluate((el) => {
    el.classList.add("bx--tile--unmeasured");
    (el as HTMLElement).style.maxHeight = "none";
  });
  expect(await rect(page, selector)).toEqual(mounted);
});

test("an open OverflowMenu sits under its button before it's positioned", async ({
  page,
}) => {
  const selector = "[data-testid=menu] .bx--overflow-menu-options";
  const mounted = await rect(page, selector);
  await page.locator(selector).evaluate((el) => {
    (el as HTMLElement).style.top = "";
    (el as HTMLElement).style.left = "";
  });
  expect(await rect(page, selector)).toEqual(mounted);
});

test("an above-header ShellBanner is the height the server reserves", async ({
  page,
}) => {
  // The server writes `--ccs-shell-offset: 2.5rem` before the page measures
  // the banner, and the banner is one line, so the shell does not move.
  const { banner, estimate } = await page.evaluate(() => {
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    return {
      banner: document
        .querySelector(".bx--shell-banner")
        ?.getBoundingClientRect().height,
      estimate: 2.5 * rem,
    };
  });
  expect(banner).toBe(estimate);
});

test("a LanguagePicker row keeps its height when the name in its own script arrives", async ({
  page,
}) => {
  // The endonym is looked up while the browser is idle, in the language's
  // own direction. Arabic is written right to left, English is not, and
  // both rows are the same height, measured as the menu first opens.
  const picker = page.getByTestId("language");
  await picker.getByRole("combobox", { name: "Language", exact: true }).click();
  const rows = picker.getByRole("option");
  await expect(rows).toHaveCount(2);
  const heights = await rows.evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height)),
  );
  expect(heights[0]).toBe(heights[1]);
});

test("an ImageCompare divider sits at its value before the script runs", async ({
  page,
}) => {
  const selector = "[data-testid=compare] .bx--image-compare__handle";
  const mounted = await rect(page, selector);
  // The server prints the position as a custom property, and the clip and
  // the divider read it. Printing it again must not move either.
  await page
    .locator("[data-testid=compare] .bx--image-compare__stage")
    .evaluate((el) =>
      (el as HTMLElement).style.setProperty(
        "--ccs-image-compare-position",
        "30",
      ),
    );
  expect(await rect(page, selector)).toEqual(mounted);
});

test("an open HoverCard sits under its trigger before it's placed", async ({
  page,
}) => {
  const selector = "[data-testid=hover-card] .bx--hover-card__content";
  const mounted = await rect(page, selector);
  // The server places the card at `align`, before the browser reads the
  // text direction or fits it to the window.
  await page
    .locator("[data-testid=hover-card] .bx--hover-card-popover")
    .evaluate((el) => {
      el.classList.remove(
        ...Array.from(el.classList).filter((name) =>
          name.startsWith("bx--popover--bottom"),
        ),
      );
      el.classList.add("bx--popover--bottom-left");
    });
  expect(await rect(page, selector)).toEqual(mounted);
});

test("an open Coachmark sits where the server printed it, before it fits", async ({
  page,
}) => {
  const selector = "[data-testid=coachmark] .bx--popover";
  const mounted = await rect(page, selector);
  // The server prints the requested side. A fit that finds room keeps it.
  await page.locator(selector).evaluate((el) => {
    for (const name of [...el.classList]) {
      if (/^bx--popover--(top|bottom|left|right)/.test(name)) {
        el.classList.remove(name);
      }
    }
    el.classList.add("bx--popover--bottom-left");
  });
  expect(await rect(page, selector)).toEqual(mounted);
});

test("a Timeline row keeps its height when the relative time arrives", async ({
  page,
}) => {
  // The server prints dates only; the browser adds "· 2 hours ago" after
  // mount. The rows must not grow when it does.
  const selector = "[data-testid=timeline] .bx--timeline__list";
  const mounted = await rect(page, selector);
  await page
    .locator("[data-testid=timeline] .bx--timeline__time")
    .evaluateAll((nodes) => {
      for (const node of nodes) {
        node.textContent = (node.textContent ?? "").split(" · ")[0];
      }
    });
  expect(await rect(page, selector)).toEqual(mounted);
});

test("a NumberRangeInput lays its fields side by side, stacked only when narrow", async ({
  page,
}) => {
  const top = (testId: string, side: "Minimum" | "Maximum") =>
    page
      .getByTestId(testId)
      .locator(`.bx--number-range-input__field input[aria-label^="${side}"]`)
      .evaluate((el) => Math.round(el.getBoundingClientRect().top));

  expect(await top("range-wide", "Minimum")).toBe(
    await top("range-wide", "Maximum"),
  );
  expect(await top("range-narrow", "Maximum")).toBeGreaterThan(
    await top("range-narrow", "Minimum"),
  );
});

test("a NumberRangeInput never sizes to its content, even as a flex item", async ({
  page,
}) => {
  const widths = await Promise.all(
    ["range-wide", "range-flex"].map((testId) =>
      page
        .getByTestId(testId)
        .locator(".bx--number-range-input")
        .evaluate((el) => Math.round(el.getBoundingClientRect().width)),
    ),
  );

  // 24rem less the parent's padding.
  expect(widths).toEqual([352, 352]);
});

test("a Flag and its code box are the same size as the server draws them", async ({
  page,
}) => {
  // Both are sized by `size` alone, so neither waits on a stylesheet, a
  // font or the code's text to settle: 32 wide and 24 high.
  const flag = await rect(page, "[data-testid=flags] svg.bx--flag");
  const box = await rect(page, "[data-testid=flags] span.bx--flag");
  expect([flag[2], flag[3]]).toEqual([32, 24]);
  expect([box[2], box[3]]).toEqual([32, 24]);
});

test("a CountryPicker row is as tall with a code box as with a drawn flag", async ({
  page,
}) => {
  // The flags load the first time the menu opens, so a row first shows its
  // code in a box of the flag's size. Switzerland has a flag and Kosovo
  // does not, so their rows differ only in what stands in front of the name.
  const picker = page.getByTestId("country");
  await picker.getByRole("combobox", { name: "Country", exact: true }).click();
  const rows = picker.getByRole("option");
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator(".bx--flag")).toBeVisible();
  const heights = await rows.evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height)),
  );
  expect(heights[0]).toBe(heights[1]);
});

test("a SelectionBar is as tall as the server draws it", async ({ page }) => {
  // The bar renders from `count` and its slots, and measures nothing: a
  // 48px row like DataTable's batch actions, then the items row, one 24px
  // tag tall with 8px of padding and a 1px rule.
  const heights = await page
    .locator(
      "[data-testid=selection] .bx--selection-bar__bar, [data-testid=selection] .bx--selection-bar__items",
    )
    .evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().height)),
    );
  expect(heights).toEqual([48, 41]);
});

test("DurationInput segments are as wide as the server printed them", async ({
  page,
}) => {
  const selector = "[data-testid=duration] .bx--duration-input__segments";
  const mounted = await rect(page, selector);
  // Each segment prints its width in digits as a custom property. Printing
  // it again, as the server does, must not move the row.
  await page
    .locator("[data-testid=duration] .bx--duration-input__segment")
    .evaluateAll((nodes) => {
      for (const node of nodes) {
        (node as HTMLElement).style.setProperty("--ccs-duration-digits", "2");
      }
    });
  expect(await rect(page, selector)).toEqual(mounted);
});
