import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/wrapped-code.html");
});

for (const name of [
  "numbers",
  "diff",
  "viewer",
  "split",
  "deep-numbers",
  "deep-viewer",
]) {
  test(`${name}: code starts on the row of its number @webkit`, async ({
    page,
  }) => {
    const { count, late } = await page
      .getByTestId(name)
      .locator(".bx--code-line")
      .evaluateAll((lines) => {
        const range = document.createRange();
        const code = lines.flatMap((line) => {
          const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const text = walker.currentNode as Text;
            const start = text.data.search(/\S/);
            if (
              start < 0 ||
              text.parentElement?.closest("[dir]")?.matches("span")
            )
              continue;
            range.setStart(text, start);
            range.setEnd(text, start + 1);
            const { top, height } = range.getBoundingClientRect();
            if (height === 0) return [];
            return {
              top: top - line.getBoundingClientRect().top,
              height,
              line,
            };
          }
          return [];
        });
        return {
          count: code.length,
          late: code
            .filter(({ top, height }) => top >= height)
            .map(({ line }) => line.textContent),
        };
      });
    expect(count).toBeGreaterThan(3);
    expect(late).toEqual([]);
  });
}

test("without numbers, code starts beside its indent @webkit", async ({
  page,
}) => {
  const code = page.getByTestId("plain").locator("code");
  const gaps = await code.evaluate((code) => {
    const range = document.createRange();
    const topOf = (offset: number) => {
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      let rest = offset;
      while (walker.nextNode()) {
        const text = walker.currentNode as Text;
        if (rest < text.length) {
          range.setStart(text, rest);
          range.setEnd(text, rest + 1);
          return range.getBoundingClientRect().top;
        }
        rest -= text.length;
      }
      return Number.NaN;
    };
    return [...(code.textContent ?? "").matchAll(/^[ \t]+(?=\S)/gm)].map(
      ({ 0: indent, index }) =>
        Math.abs(Math.round(topOf(index + indent.length) - topOf(index))),
    );
  });
  expect(gaps).toEqual([0, 0, 0, 0, 0]);
  expect(
    await code.evaluate((code) => {
      getSelection()?.selectAllChildren(code);
      return getSelection()?.toString();
    }),
  ).toContain("\n    config.setMaximumPoolSize(settings.size());\n\tconfig.");
});

for (const name of ["plain", "numbers", "viewer"]) {
  test(`${name}: a first word breaks after its hyphen @webkit`, async ({
    page,
  }) => {
    const rows = await page.getByTestId(name).evaluate((snippet) => {
      const range = document.createRange();
      const walker = document.createTreeWalker(snippet, NodeFilter.SHOW_TEXT);
      const tops: number[] = [];
      let all = "";
      while (walker.nextNode()) {
        const text = walker.currentNode as Text;
        for (let i = 0; i < text.length; i++) {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          tops.push(Math.round(range.getBoundingClientRect().top));
        }
        all += text.data;
      }
      const word = "--max-connection-lifetime=1800";
      const start = all.indexOf(word);
      const second = tops.findIndex((top, i) => i > start && top > tops[start]);
      return [word.slice(0, second - start), word.slice(second - start)];
    });
    expect(rows).toEqual(["--max-connection-", "lifetime=1800"]);
  });
}

/** The left edge of each row's first letter, and whether all are in view. */
function readRows(lines: Element[]) {
  const range = document.createRange();
  return lines.map((line) => {
    // A line is wider than its row when its padding is.
    const box = (line.closest("[data-testid]") ?? line).getBoundingClientRect();
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const lefts: number[] = [];
    let isInView = true;
    let last = Number.NEGATIVE_INFINITY;
    while (walker.nextNode()) {
      const text = walker.currentNode as Text;
      if (text.parentElement?.closest(".bx--visually-hidden")) continue;
      for (const { index } of text.data.matchAll(/\S/g)) {
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const { left, right, top } = range.getBoundingClientRect();
        if (top > last + 2) lefts.push(Math.round(left - box.left));
        last = Math.max(last, top);
        isInView &&= left >= box.left && right <= box.right;
      }
    }
    return { lefts, isInView };
  });
}

for (const name of ["deep-numbers", "deep-tabs", "deep-viewer"]) {
  test(`${name}: a deep indent leaves the code in view @webkit`, async ({
    page,
  }) => {
    const lines = await page
      .getByTestId(name)
      .locator(".bx--code-line")
      .evaluateAll(readRows);
    expect(lines.length).toBeGreaterThan(3);
    expect(lines.map(({ isInView }) => isInView)).toEqual(
      lines.map(() => true),
    );
  });
}

test("a line goes on at its own indent, also with tabs @webkit", async ({
  page,
}) => {
  const read = (name: string) =>
    page.getByTestId(name).locator(".bx--code-line").evaluateAll(readRows);
  const [flush, spaces] = await read("deep-numbers");
  const tabs = (await read("deep-tabs")).slice(0, 3);
  // A tab stop is 1px off per tab in WebKit.
  const column = (spaces.lefts[0] - flush.lefts[0]) / 4;
  for (const [index, { lefts }] of tabs.entries()) {
    expect(lefts.length).toBeGreaterThan(1);
    for (const left of lefts)
      expect(
        Math.abs(left - flush.lefts[0] - 4 * (index + 1) * column),
      ).toBeLessThan(column / 2);
  }
  for (const { lefts } of (await read("deep-viewer")).slice(7, 9))
    expect(Math.abs(lefts[1] - lefts[0] - 2 * column)).toBeLessThan(column / 2);
});
