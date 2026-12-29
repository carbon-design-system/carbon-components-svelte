import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const shadow = (page: Page, selector: string, pseudo?: string) =>
  page
    .locator(selector)
    .first()
    .evaluate(
      (element, part) => getComputedStyle(element, part).boxShadow,
      pseudo,
    );

const layers = (value: string) => value.match(/rgba?\(/g)?.length ?? 0;

test.describe("Tokens for marks, trays, notifications and grooves", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
  });

  test("draw the focus ring of a slider above the handle's shadow", async ({
    page,
  }) => {
    await page.goto("/tactile-tokens.html");
    const thumb = ".bx--slider__thumb";
    const own = "rgb(134, 139, 146) 0px 0px 0px 1px";
    expect(await shadow(page, thumb)).toContain(own);
    await page.locator(thumb).focus();
    const focused = await shadow(page, thumb);
    expect(focused).toMatch(/^rgb\(15, 98, 254\) 0px 0px 0px 2px inset/);
    expect(focused).toContain(own);

    await page.evaluate(() =>
      document.documentElement.style.setProperty(
        "--ccs-slider-handle-ring",
        "0 0 0 4px rgb(1 2 3)",
      ),
    );
    expect(await shadow(page, thumb)).toMatch(
      /^rgb\(1, 2, 3\) 0px 0px 0px 4px/,
    );
  });

  test("leave parts inside others, off or inverse flat", async ({ page }) => {
    await page.goto("/tactile-tokens.html");
    expect(layers(await shadow(page, ".bx--text-input"))).toBe(1);
    expect(layers(await shadow(page, ".bx--list-box"))).toBe(1);
    expect(await shadow(page, ".bx--list-box .bx--text-input")).toBe("none");
    expect(layers(await shadow(page, ".bx--prompt-input"))).toBe(1);
    expect(await shadow(page, ".bx--prompt-input .bx--text-area")).toBe("none");
    expect(
      await shadow(
        page,
        ".bx--checkbox:disabled + .bx--checkbox-label",
        "::before",
      ),
    ).toBe("none");
    expect(
      await shadow(
        page,
        ".bx--radio-button:disabled + label .bx--radio-button__appearance",
      ),
    ).toBe("none");
    const icon = (kind: string) =>
      page
        .locator(`.bx--inline-notification--${kind} svg`)
        .first()
        .evaluate((node) => {
          const { backgroundColor, paddingTop } = getComputedStyle(node);
          return [backgroundColor, paddingTop];
        });
    expect(await icon("warning")).toEqual(["rgb(255, 255, 255)", "5px"]);
    expect(await icon("error")).toEqual(["rgba(0, 0, 0, 0)", "0px"]);
  });

  test("keep the height of a switcher and a notification", async ({ page }) => {
    const heights = () =>
      page
        .locator(
          ".bx--content-switcher, .bx--inline-notification, .bx--toast-notification",
        )
        .evaluateAll((parts) =>
          parts.map((part) => part.getBoundingClientRect().height),
        );
    await page.goto("/tactile-tokens.html");
    const drawn = await heights();
    await page.goto("/tactile-tokens.html?plain");
    expect(drawn).toEqual(await heights());
  });

  test("change nothing in high contrast", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    const picture = async () => (await page.screenshot()).toString("base64");
    await page.goto("/tactile-tokens.html?plain");
    const plain = await picture();
    await page.goto("/tactile-tokens.html");
    expect((await picture()) === plain).toBe(true);
  });
});
