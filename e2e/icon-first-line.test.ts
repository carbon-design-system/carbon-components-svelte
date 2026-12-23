import { expect, test } from "./helpers/host";

test("an icon beside its text centers on the first line", async ({ page }) => {
  await page.goto("/icon-first-line.html");
  await page.evaluate(() => document.fonts.ready);

  for (const id of ["wrapped", "short"]) {
    const rows = await page.getByTestId(id).evaluate((root) =>
      [...root.children].map((row) => {
        const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        let text = walker.nextNode();
        while (text && !text.textContent?.startsWith("Failed")) {
          text = walker.nextNode();
        }
        const icon = row.querySelector("svg");
        if (!text || !icon) throw new Error(`no icon and text in ${row}`);
        const range = document.createRange();
        range.selectNodeContents(text);
        const line = range.getClientRects()[0];
        const box = icon.getBoundingClientRect();
        return {
          name: row.outerHTML.slice(0, 60),
          lines: range.getClientRects().length,
          offset: (box.top + box.bottom - line.top - line.bottom) / 2,
        };
      }),
    );
    expect(rows).toHaveLength(12);
    for (const { name, lines, offset } of rows) {
      if (id === "wrapped") expect(lines, name).toBeGreaterThan(1);
      expect.soft(Math.abs(offset), `${id} ${name}`).toBeLessThanOrEqual(1);
    }
  }
});
