import type { Browser, Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";

/**
 * A fluid single date picker's invalid outline is drawn once. The wrapper and
 * the container inside it sit on boxes a pixel apart, so outlining both drew
 * two red lines along the bottom edge. A 1px divider separates the field from
 * its message, as in the warn state.
 */
test("a fluid invalid date picker draws one outline and a divider", async ({
  page,
}) => {
  await page.goto("/fluid-date-picker.html");

  const picker = page.getByTestId("fluid-date-picker-single-invalid");
  expect.soft(await outlined(picker)).toHaveLength(1);

  // The divider stays inside the outline. The input's own border would run
  // from edge to edge and cut it (#6691).
  const line = await picker
    .locator(".bx--date-picker-input__wrapper")
    .evaluate((el) => {
      const { left, right, borderBottomWidth, borderBottomStyle } =
        getComputedStyle(el, "::after");
      return {
        left,
        right,
        border: `${borderBottomWidth} ${borderBottomStyle}`,
      };
    });
  expect(line).toEqual({ left: "16px", right: "16px", border: "1px solid" });
  expect(
    await picker
      .locator(".bx--date-picker__input")
      .evaluate((el) => getComputedStyle(el).borderBottomColor),
  ).toBe(TRANSPARENT);
});

const RED = "rgb(218, 30, 40)";
const TRANSPARENT = "rgba(0, 0, 0, 0)";

/** The elements of `root` (and `root`) that draw a visible outline. */
async function outlined(root: Locator) {
  const all = await root.evaluate((el) =>
    [el, ...el.querySelectorAll("*")].map((node) => {
      const { outlineStyle, outlineWidth, outlineColor } =
        getComputedStyle(node);
      return {
        cls: String(node.getAttribute("class")),
        outlineStyle,
        outlineWidth,
        outlineColor,
      };
    }),
  );
  return all.filter(
    (node) =>
      node.outlineStyle !== "none" &&
      Number.parseFloat(node.outlineWidth) &&
      node.outlineColor !== TRANSPARENT,
  );
}

/**
 * The fixture as the server writes it, with JavaScript off. The picker's own
 * status classes come from its cells, which register after the picker's markup
 * is written, so the server's picker is always `--neutral`; the cells mark
 * their own containers. Reloading the mounted DOM with the picker's classes
 * put back to the server's stands in for that markup (`DatePickerFluid.ssr`
 * checks the real markup).
 */
async function serverMarkup(
  page: Page,
  browser: Browser,
  baseURL: string | undefined,
) {
  await page.goto("/fluid-date-picker.html");
  await expect(
    page.getByTestId("fluid-date-picker-single-invalid"),
  ).toBeVisible();
  const html = await page.evaluate(() => {
    for (const script of document.querySelectorAll("script")) script.remove();
    for (const picker of document.querySelectorAll(".bx--date-picker--fluid")) {
      picker.classList.remove(
        "bx--date-picker--fluid--invalid",
        "bx--date-picker--fluid--warn",
        "bx--date-picker--fluid--readonly",
      );
      picker.classList.add("bx--date-picker--fluid--neutral");
    }
    return document.documentElement.outerHTML;
  });

  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  const staticPage = await context.newPage();
  // Load the page URL first so stylesheet links still resolve.
  await staticPage.goto("/fluid-date-picker.html");
  await staticPage.setContent(html);
  return { staticPage, context };
}

test("server markup of a fluid invalid date picker is outlined once", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/fluid-date-picker.html");
  const hydrated = page.getByTestId("fluid-date-picker-single-invalid");
  await expect(hydrated).toBeVisible();
  const height = (await hydrated.boundingBox())?.height;

  const { staticPage, context } = await serverMarkup(page, browser, baseURL);
  const picker = staticPage.getByTestId("fluid-date-picker-single-invalid");
  const drawn = await outlined(picker);
  expect(drawn).toHaveLength(1);
  expect(drawn[0].outlineColor).toBe(RED);
  // No jump when the picker hydrates and its wrapper takes the outline.
  expect((await picker.boundingBox())?.height).toBe(height);
  await context.close();
});

test("server markup of a fluid range has the bottom lines of the hydrated one", async ({
  page,
  browser,
  baseURL,
}) => {
  const { staticPage, context } = await serverMarkup(page, browser, baseURL);
  const divider = (id: string) =>
    staticPage
      .getByTestId(`fluid-date-picker-${id}`)
      .locator(".bx--date-picker-container")
      .last()
      .evaluate((el) => getComputedStyle(el).borderBlockEndColor);

  // Transparent beside an error, whose outline goes around both cells.
  expect(await divider("range-invalid")).toBe(TRANSPARENT);
  const neutral = await divider("range-neutral");
  expect(neutral).not.toBe(TRANSPARENT);
  expect(await divider("range-warn")).toBe(neutral);

  // The range keeps its per-cell outline on the invalid cell.
  const drawn = await outlined(
    staticPage.getByTestId("fluid-date-picker-range-invalid"),
  );
  expect(drawn).toHaveLength(1);
  expect(drawn[0].outlineColor).toBe(RED);
  await context.close();
});

test("a fluid range with a warning keeps its bottom line and gets a divider", async ({
  page,
}) => {
  await page.goto("/fluid-date-picker.html");
  const lines = (id: string) =>
    page
      .getByTestId(`fluid-date-picker-${id}`)
      .locator(".bx--date-picker-container")
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const { borderBlockEndWidth, borderBlockEndColor } =
            getComputedStyle(cell);
          const wrapper = cell.querySelector(".bx--date-picker-input__wrapper");
          if (!wrapper) throw new Error("no field");
          const divider = getComputedStyle(wrapper, "::after");
          return {
            line: `${borderBlockEndWidth} ${borderBlockEndColor}`,
            divider:
              divider.content === "none"
                ? null
                : [divider.borderBlockEndColor, divider.left, divider.right],
          };
        }),
      );

  const [{ line }] = await lines("range-neutral");
  const [{ divider }] = await lines("single-invalid");
  expect(line).not.toContain(TRANSPARENT);
  expect(divider).not.toBeNull();
  expect(await lines("range-warn")).toEqual([
    { line, divider },
    { line, divider: null },
  ]);
  const [invalid, other] = await lines("range-invalid");
  expect(invalid.divider).toEqual(divider);
  expect(other.divider).toBeNull();
});

test("forced colors: each cell of a fluid range with a warning has an edge", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, forcedColors: "active" });
  const page = await context.newPage();
  await page.goto("/fluid-date-picker.html");
  const edges = await page
    .getByTestId("fluid-date-picker-range-warn")
    .locator(".bx--date-picker-container")
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const { outlineStyle, outlineWidth } = getComputedStyle(cell);
        return `${outlineWidth} ${outlineStyle}`;
      }),
    );
  expect(edges).toEqual(["1px solid", "1px solid"]);
  await context.close();
});

test("the messages of a fluid range start on one line", async ({ page }) => {
  await page.goto("/fluid-date-picker.html");
  const messages = await page
    .getByTestId("fluid-date-picker-range-invalid-warn")
    .locator(".bx--form-requirement")
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const { top, height } = node.getBoundingClientRect();
        return { top, height };
      }),
    );
  expect(messages).toHaveLength(2);
  expect(messages[0].height).toBeGreaterThan(messages[1].height);
  expect(messages[0].top).toBe(messages[1].top);
});
