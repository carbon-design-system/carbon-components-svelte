import { expect, test } from "./helpers/host";

const FIELDS = [
  ".bx--text-input",
  ".bx--list-box",
  ".bx--select-input",
  ".bx--number input",
  ".bx--date-picker__input",
  ".bx--text-area",
  ".bx--tag-input",
]
  .map((field) => `.column > * ${field}:not(.bx--list-box *)`)
  .join(",");

test.describe("--ccs-field-* tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1500 });
    await page.goto("/field-tokens.html");
  });

  test("draw one line around every field in every state", async ({ page }) => {
    for (const state of [
      "At rest",
      "Error",
      "Warning",
      "Disabled",
      "Read-only",
    ]) {
      const edges = await page
        .getByTestId(state)
        .locator(FIELDS)
        .evaluateAll((fields) =>
          fields.map((field) => {
            const { borderWidth, borderColor } = getComputedStyle(field);
            return `${borderWidth} ${borderColor}`;
          }),
        );
      expect(edges).toHaveLength(10);
      expect(
        edges.filter((edge) => !/^1px 1px 2px rgba?\([^)]*\)$/.test(edge)),
      ).toEqual([]);
    }
  });

  test("keep a list box's focus ring and menu as wide as its edge", async ({
    page,
  }) => {
    const box = page.getByTestId("At rest").locator(".bx--dropdown");
    await box.locator(".bx--list-box__field").click();
    const rects = await box.evaluate((node) =>
      [
        node,
        node.querySelector(".bx--list-box__field"),
        node.querySelector(".bx--list-box__menu"),
      ].map((part) => {
        const { left, right, top, bottom } = (
          part as Element
        ).getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
    const [edge, field, menu] = rects;
    expect(field).toEqual(edge);
    expect([menu.left, menu.right, menu.top]).toEqual([
      edge.left,
      edge.right,
      edge.bottom,
    ]);
  });

  test("draw one line between fields that touch, and none on a fluid field", async ({
    page,
  }) => {
    const more = page.getByTestId("more");
    const sides = (selector: string) =>
      more.locator(selector).evaluateAll((fields) =>
        fields.map((field) => {
          const style = getComputedStyle(field);
          return [style.borderLeftWidth, style.borderRightWidth].join(" ");
        }),
      );

    expect(
      await sides(
        ".bx--input-group :is(.bx--text-input, .bx--list-box):not(.bx--list-box *)",
      ),
    ).toEqual(["1px 1px", "0px 1px", "0px 1px"]);
    expect(await sides(".bx--date-picker__input")).toEqual([
      "1px 1px",
      "0px 1px",
    ]);
    expect(
      await sides(".bx--time-picker :is(.bx--text-input, .bx--select-input)"),
    ).toEqual(["1px 1px", "0px 1px"]);
    expect(await sides(".bx--text-input--fluid .bx--text-input")).toEqual([
      "0px 0px",
    ]);
  });
});
