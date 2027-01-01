import { expect, test } from "./helpers/host";

// An inline list box's status icon sits between the value and the chevron.
// The field made room for the invalid icon but not the warning one, which
// drew over the value. A clearable Dropdown's clear button sits there too,
// and the inline field's own padding and icon offset outranked the room
// reserved for it.
test("inline list box status icons clear the value", async ({ page }) => {
  await page.goto("/list-box-inline-status.html");
  await expect(page.locator(".bx--list-box__invalid-icon")).toHaveCount(6);

  const gaps = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        ".bx--list-box--inline, .bx--multi-select--inline",
      ),
    ].map((box) => {
      const value = box.querySelector(".bx--list-box__label");
      if (!value) return { id: box.className, gaps: [Number.NaN] };
      const range = document.createRange();
      range.selectNodeContents(value);
      // Left to right: value, MultiSelect's count tag, status icon,
      // Dropdown's clear button.
      const edges = [
        range.getBoundingClientRect(),
        box.querySelector(".bx--tag"),
        box.querySelector(".bx--list-box__invalid-icon"),
        box.querySelector(".bx--list-box__selection"),
      ]
        .map((part) =>
          part instanceof Element ? part.getBoundingClientRect() : part,
        )
        .filter((rect): rect is DOMRect => rect != null);
      return {
        id: box.className,
        gaps: edges
          .slice(1)
          .map((rect, i) => Math.round(rect.left - edges[i].right)),
      };
    }),
  );

  expect(gaps).toHaveLength(9);
  for (const { id, gaps: boxGaps } of gaps) {
    for (const gap of boxGaps) {
      expect.soft(gap, id).toBeGreaterThanOrEqual(0);
    }
  }
});

test("an inline MultiSelect looks like an inline Dropdown", async ({
  page,
}) => {
  await page.goto("/list-box-inline-status.html");

  const [dropdown, multiSelect] = await page
    .getByTestId("same")
    .locator(".bx--list-box")
    .evaluateAll((boxes) =>
      boxes.map((box) => {
        const { x, y, right, width, height } = box.getBoundingClientRect();
        const text = box
          .querySelector(".bx--list-box__label")
          ?.getBoundingClientRect();
        const label = box.parentElement
          ?.querySelector("label, .bx--label")
          ?.getBoundingClientRect();
        const arrow = box
          .querySelector(".bx--list-box__menu-icon")
          ?.getBoundingClientRect();
        return {
          width,
          height,
          gap: x - (label?.right ?? 0),
          background: getComputedStyle(box).backgroundColor,
          textStart: (text?.x ?? 0) - x,
          textTop: (text?.y ?? 0) - y,
          arrowEnd: right - (arrow?.right ?? 0),
        };
      }),
    );

  expect(multiSelect).toEqual(dropdown);
});
