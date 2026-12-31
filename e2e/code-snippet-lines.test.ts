import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

const sourceLines = [
  'import { Button } from "carbon-components-svelte";',
  "",
  "export function save(items) {",
  "  const total = items.length;",
];

test.describe("CodeSnippet line features", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/code-snippet-lines.html");
  });

  test("selecting the code selects the source, with no gutter in it", async ({
    page,
  }) => {
    const selected = await page
      .getByTestId("snippet-lines")
      .evaluate((root) => {
        const pre = root.querySelector("pre") as HTMLPreElement;
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = getSelection() as Selection;
        selection.removeAllRanges();
        selection.addRange(range);
        return { selection: selection.toString(), text: pre.textContent };
      });
    // The blank line survives, and so do the leading spaces.
    expect(selected.selection.split("\n").slice(0, 4)).toEqual(sourceLines);
    expect(selected.selection).not.toMatch(/^\s*\d/);
    expect(selected.text?.split("\n").slice(0, 4)).toEqual(sourceLines);
  });

  test("a diff's marker column is not selected", async ({ page }) => {
    const selected = await page.getByTestId("snippet-diff").evaluate((root) => {
      const pre = root.querySelector("pre") as HTMLPreElement;
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = getSelection() as Selection;
      selection.removeAllRanges();
      selection.addRange(range);
      return selection.toString();
    });
    expect(selected.split("\n")[1]).toBe("  const total = items.length;");
  });

  test("draws the gutter and the highlight", async ({ page }) => {
    const lines = page.getByTestId("snippet-lines").locator(".bx--code-line");
    await expect(lines).toHaveCount(7);
    await expect(lines.nth(2)).toHaveClass(/bx--code-line--highlighted/);
    expect(
      await lines
        .nth(0)
        .evaluate((line) => getComputedStyle(line, "::before").content),
    ).toContain("1");
    // Each line is one 1rem row, highlighted or not, as in a plain snippet.
    const heights = await lines.evaluateAll((all) =>
      all.map((line) => line.getBoundingClientRect().height),
    );
    expect(new Set(heights)).toEqual(new Set([16]));
  });

  test("wraps under the code, not the number", async ({ page }) => {
    const wrapped = page
      .getByTestId("snippet-lines-wrapped")
      .locator(".bx--code-line")
      .nth(4);
    const [lineHeight, left, textLeft] = await wrapped.evaluate((line) => {
      const range = document.createRange();
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      let text = walker.nextNode() as Text;
      while (!text.data.trim()) text = walker.nextNode() as Text;
      range.selectNodeContents(line);
      range.setStart(text, text.data.search(/\S/));
      const rects = [...range.getClientRects()];
      return [
        line.getBoundingClientRect().height,
        // The last row of text, then the first.
        Math.round(rects[rects.length - 1].left),
        Math.round(rects[0].left),
      ];
    });
    expect(lineHeight).toBeGreaterThan(16);
    // Both rows start at the first one's indent, not under the number.
    expect(left).toBe(textLeft);
  });

  test("keeps the numbers in view while a long line scrolls", async ({
    page,
  }) => {
    const container = page.getByTestId("snippet-lines").getByRole("textbox");
    const before = await container.screenshot();
    const scrolled = await container.evaluate((element) => {
      element.scrollLeft = 200;
      return element.scrollLeft;
    });
    expect(scrolled).toBe(200);
    const box = await container.boundingBox();
    if (!box) throw new Error("no box");
    const numbers = { x: 0, y: 0, width: 60, height: box.height };
    const crop = (image: Buffer) =>
      page.evaluate(
        async ({ source, area }) => {
          const bitmap = await createImageBitmap(
            await (await fetch(source)).blob(),
          );
          const canvas = new OffscreenCanvas(area.width, area.height);
          const context = canvas.getContext("2d");
          context?.drawImage(bitmap, 0, 0);
          return String(
            context?.getImageData(0, 0, area.width, area.height).data,
          );
        },
        {
          source: `data:image/png;base64,${image.toString("base64")}`,
          area: numbers,
        },
      );
    expect(await crop(await container.screenshot())).toBe(await crop(before));
  });

  test("runs a line to both edges of the snippet", async ({ page }) => {
    for (const id of ["snippet-lines", "snippet-diff", "snippet-diff-result"]) {
      const edges = await page.getByTestId(id).evaluate((snippet) => {
        const line = snippet.querySelector(".bx--code-line") as HTMLElement;
        const box = snippet.getBoundingClientRect();
        const { left, right } = line.getBoundingClientRect();
        // A long line goes on past the edge.
        return [left - box.left, Math.min(right, box.right) - box.right];
      });
      expect(edges, id).toEqual([0, 0]);
    }
  });

  test("shows a tint through the copy button once no code is under it", async ({
    page,
  }) => {
    const background = (id: string) =>
      page
        .getByTestId(id)
        .getByRole("button", { name: "Copy to clipboard" })
        .evaluate((button) => getComputedStyle(button).backgroundColor);
    expect(await background("snippet-diff")).toBe("rgba(0, 0, 0, 0)");
    // The long line goes on under the button.
    expect(await background("snippet-lines")).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("fits a number's gutter to its digits on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const gutter = (id: string) =>
      page
        .getByTestId(id)
        .locator(".bx--code-line")
        .first()
        .evaluate((line) =>
          Number.parseFloat(getComputedStyle(line, "::before").width),
        );
    const one = await gutter("snippet-lines");
    expect(one).toBeLessThan(50);
    expect(await gutter("snippet-lines-wrapped")).toBeGreaterThan(one);
  });

  test("shows as many rows as a plain snippet", async ({ page }) => {
    const heights = await Promise.all(
      ["snippet-rows-16", "snippet-plain-16"].map((id) =>
        page
          .getByTestId(id)
          .evaluate((snippet) => snippet.getBoundingClientRect().height),
      ),
    );
    expect(heights[0]).toBe(heights[1]);
  });

  test("counts expandable rows from the lines", async ({ page }) => {
    const numbered = page.getByTestId("snippet-rows-15");
    await expect(
      page
        .getByTestId("snippet-rows-16")
        .getByRole("button", { name: "Show more" }),
    ).toBeVisible();
    await expect(
      numbered.getByRole("button", { name: "Show more" }),
    ).toHaveCount(0);
    const clipped = await numbered
      .getByRole("textbox")
      .evaluate((element) => element.scrollHeight - element.clientHeight);
    expect(clipped).toBe(0);
  });

  test("describes the highlighted lines to assistive tech", async ({
    page,
  }) => {
    const textbox = page.getByTestId("snippet-lines").getByRole("textbox");
    await expect(textbox).toHaveAccessibleDescription(
      "Lines 3, 5 to 6 highlighted.",
    );
    const diff = page.getByTestId("snippet-diff").getByRole("textbox");
    await expect(diff).toHaveAccessibleDescription(
      "Line 2 added. Line 2 removed.",
    );
  });

  test("keeps the gutter out of the textbox's accessible value", async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "chromium",
      "The accessibility tree is read through CDP",
    );
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Accessibility.enable");
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const textbox = nodes.find((node) => node.role?.value === "textbox");
    const value = String(textbox?.value?.value);
    expect(value.split("\n").slice(0, 4)).toEqual(sourceLines);
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .include("#app")
      .exclude('[data-testid="big"]')
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test("marks a line by more than color in forced colors", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const highlighted = page
      .getByTestId("snippet-lines")
      .locator(".bx--code-line--highlighted")
      .first();
    // On the line's number, which covers the line's own.
    expect(
      await highlighted.evaluate(
        (line) => getComputedStyle(line, "::before").backgroundImage,
      ),
    ).toContain("linear-gradient");
    // The diff's markers are text, so they stay.
    const marker = await page
      .getByTestId("snippet-diff")
      .locator(".bx--code-line--added")
      .evaluate((line) => getComputedStyle(line, "::before").content);
    expect(marker).toContain("+");
  });

  test("keeps the code and gutter on the left in right-to-left", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const snippet = page.getByTestId("snippet-lines");
    const container = snippet.getByRole("textbox");
    expect(
      await container.evaluate((el) => getComputedStyle(el).direction),
    ).toBe("ltr");
    const [textLeft, lineLeft, copyLeft] = await snippet
      .locator(".bx--code-line")
      .first()
      .evaluate((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        const button = line
          .closest(".bx--snippet")
          ?.querySelector(".bx--copy-btn") as HTMLElement;
        return [
          range.getBoundingClientRect().left,
          line.getBoundingClientRect().left,
          button.getBoundingClientRect().left,
        ];
      });
    // The copy button is chrome: it moves to the start side, the left, and
    // the gutter's 72px start after it.
    expect(copyLeft - lineLeft).toBe(8);
    expect(Math.round(textLeft - lineLeft)).toBe(32 + 72);
  });

  test("colors the code through the syntax subpackage, line by line", async ({
    page,
  }) => {
    const supported = await page.evaluate(() => "highlights" in CSS);
    test.skip(!supported, "No CSS Custom Highlight API");
    await expect
      .poll(() =>
        page.evaluate(() => ({
          keyword: CSS.highlights.get("syntax-definition-keyword")?.size ?? 0,
          comment: CSS.highlights.get("syntax-comment")?.size ?? 0,
          string: CSS.highlights.get("syntax-string")?.size ?? 0,
        })),
      )
      // `const` twice, one comment, one string, from text with its line breaks.
      .toEqual({ keyword: 2, comment: 1, string: 1 });
  });

  test("renders 5,000 lines", async ({ page }) => {
    await page.getByTestId("show-big").click();
    const snippet = page.getByTestId("snippet-big");
    await expect(snippet.locator(".bx--code-line")).toHaveCount(5000);
    await expect(
      snippet.getByRole("button", { name: "Show more" }),
    ).toBeVisible();
    await expect(snippet.getByRole("textbox")).toHaveAccessibleDescription(
      "Lines 2 to 4, 4990 highlighted.",
    );
  });
});
