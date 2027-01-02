import { contrastRatio } from "plautus";
import { expect, type Page, test } from "./helpers/host";

/** Browsers leave out backgrounds, so text stands on white paper. */
async function paleTexts(page: Page) {
  const texts = await page.locator("main").evaluate((main) => {
    const found: { text: string; color: string }[] = [];
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim();
      const parent = walker.currentNode.parentElement;
      if (!text || !parent?.checkVisibility()) continue;
      const { color, fill } = getComputedStyle(parent);
      found.push({ text, color: parent.closest("svg") ? fill : color });
    }
    // A chart's slider has a value, but draws no text.
    const inputs = main.querySelectorAll<HTMLInputElement>(
      "input:not([type='range'])",
    );
    for (const input of inputs) {
      found.push({ text: input.value, color: getComputedStyle(input).color });
    }
    return found;
  });
  expect(texts.length).toBeGreaterThan(40);
  return texts.filter(
    ({ color }) => (contrastRatio(color, "rgb(255, 255, 255)") ?? 0) < 4.5,
  );
}

async function print(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
}

const COLORS = { background: "#0b1f2a", "text-primary": "#e6f4f1" };

for (const [name, query] of [
  ["Gray 80", "theme=g80"],
  ["Gray 90", "theme=g90"],
  ["Gray 100", "theme=g100"],
  ["a dark zone in a white page", "theme=white&zone=g100"],
  ["a white zone in a dark page", "theme=g100&zone=white"],
  [
    "Gray 100 with colors of its own",
    `theme=g100&tokens=${encodeURIComponent(JSON.stringify(COLORS))}`,
  ],
]) {
  test(`prints ${name} with text that reads on white paper`, async ({
    page,
  }) => {
    await page.goto(`/print-theme.html?${query}`);
    await print(page);
    expect(await paleTexts(page)).toEqual([]);
  });
}

test("a dark theme prints without its own colors, and has them back after", async ({
  page,
}) => {
  const tokens = { ...COLORS, "--ccs-radius-control": "8px" };
  await page.goto(
    `/print-theme.html?theme=g100&tokens=${encodeURIComponent(JSON.stringify(tokens))}`,
  );
  const applied = () =>
    page.evaluate(() => {
      const { style } = document.documentElement;
      return [
        "--cds-background",
        "--cds-text-primary",
        "--ccs-radius-control",
        "color-scheme",
      ].map((name) => style.getPropertyValue(name));
    });
  const before = await applied();
  expect(before).toEqual(["#0b1f2a", "#e6f4f1", "8px", "dark"]);

  await print(page);
  expect(await applied()).toEqual(["", "", "8px", ""]);

  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  expect(await applied()).toEqual(before);
});
