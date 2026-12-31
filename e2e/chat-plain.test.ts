import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const edges = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return [left, right];
    });

const bubble = (id: string) =>
  `[data-testid="${id}"] .bx--chat-message__bubble`;

test.describe("plain messages", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/chat-plain.html");
    await parity(page).toHold("axe", { include: "#app" });
  });

  for (const width of [1056, 704, 390])
    test(`the column lines up with a composer of the same width at ${width}px, also beside a scrollbar`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 600 });
      await page.goto("/chat-plain.html");
      const composer = await edges(page, ".bx--prompt-input");
      await expect
        .poll(() => edges(page, bubble("answer-0")))
        .toEqual(composer);

      // A scrollbar that takes room, as on Windows.
      await page.addStyleTag({
        content: "[data-testid=log]::-webkit-scrollbar { width: 16px; }",
      });
      await expect
        .poll(async () => (await edges(page, bubble("answer-0")))[0])
        .toBe(composer[0]);
      expect(
        await page
          .getByTestId("log")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0);
    });

  test("messages out of view don't make the page higher", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await page.goto("/chat-plain.html?turns=8");
    const log = page.getByTestId("log");
    await expect
      .poll(() => log.evaluate((el) => el.scrollHeight - el.clientHeight))
      .toBeGreaterThan(1000);
    const over = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(over).toBe(0);
  });

  test("uses smaller text in a narrow log", async ({ page }) => {
    await page.goto("/chat-plain.html");
    const text = page
      .locator('[data-testid="answer-0"] .bx--prose > p')
      .first();
    const size = () => text.evaluate((el) => getComputedStyle(el).fontSize);

    await expect.poll(size).toBe("16px");
    await page.setViewportSize({ width: 390, height: 800 });
    await expect.poll(size).toBe("14px");
  });

  // Safari doesn't correct the scroll position when a skipped answer turns
  // out to be taller than its placeholder.
  test("an answer out of view keeps its height", async ({ page }) => {
    await page.goto("/chat-plain.html?turns=20");
    const first = page.getByTestId("answer-0");
    await expect
      .poll(() =>
        first.evaluate((el) => getComputedStyle(el).contentVisibility),
      )
      .toBe("auto");
    const height = () => first.evaluate((el) => el.offsetHeight);
    const skipped = await height();
    await first.evaluate((el) => {
      el.style.contentVisibility = "visible";
    });
    expect(await height()).toBe(skipped);
  });

  test("an answer out of view gets its height at a new width", async ({
    page,
  }) => {
    await page.goto("/chat-plain.html?turns=20");
    const first = page.getByTestId("answer-0");
    const visibility = () =>
      first.evaluate((el) => getComputedStyle(el).contentVisibility);
    await expect.poll(visibility).toBe("auto");
    const height = () => first.evaluate((el) => el.offsetHeight);
    const wide = await height();

    await page.setViewportSize({ width: 390, height: 600 });
    await expect.poll(height).not.toBe(wide);
    await expect.poll(visibility).toBe("auto");
    const skipped = await height();
    await first.evaluate((el) => {
      el.style.contentVisibility = "visible";
    });
    expect(await height()).toBe(skipped);
  });

  test("the caret follows the last word of Prose", async ({ page }) => {
    await page.goto("/chat-plain.html?streaming");
    const content = (selector: string) =>
      page
        .locator(selector)
        .last()
        .evaluate((el) => getComputedStyle(el, "::after").content);

    expect(await content(bubble("answer-next"))).toBe("none");
    expect(await content(`${bubble("answer-next")} .bx--prose > p`)).toBe('""');
  });

  test("an English answer on a right-to-left page keeps its direction", async ({
    page,
  }) => {
    await page.goto("/chat-plain.html?dir=rtl");
    expect(
      await page
        .locator(bubble("answer-0"))
        .evaluate((el) => getComputedStyle(el).direction),
    ).toBe("ltr");
  });

  test("in forced colors, your own message has the outline", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/chat-plain.html");
    const outline = (id: string) =>
      page
        .locator(bubble(id))
        .evaluate((el) => getComputedStyle(el).outlineStyle);

    expect(await outline("question-0")).toBe("solid");
    expect(await outline("answer-0")).toBe("none");
  });
});
