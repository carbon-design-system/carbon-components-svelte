import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const bubble = (message: Locator) =>
  message.locator(".bx--chat-message__bubble");

/** Its lines, its width, and the space right of the widest line. */
const measure = (message: Locator) =>
  bubble(message).evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
    const box = node.getBoundingClientRect();
    const padding = Number.parseFloat(getComputedStyle(node).paddingRight);
    return {
      lines: lines.length,
      width: Math.round(box.width),
      space: Math.floor(
        box.right - padding - Math.max(...lines.map(({ right }) => right)),
      ),
    };
  });

test.describe("ChatMessage bubble", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/chat-bubble.html");
    await page.evaluate(() => document.fonts.ready);
  });

  test("is as wide as its text, and keeps the number of lines", async ({
    page,
  }) => {
    for (const id of ["update", "clear", "id", "german"]) {
      const message = page.getByTestId(id);
      await expect
        .poll(async () => (await measure(message)).space)
        .toBeLessThan(2);
      const { lines, width } = await measure(message);
      expect(lines).toBe(2);
      expect(width).toBeLessThan(290);
    }
  });

  test("follows the width of the log and the text", async ({ page }) => {
    await page.getByTestId("narrow").click();
    const german = page.getByTestId("german");
    await expect.poll(async () => (await measure(german)).lines).toBe(3);
    expect((await measure(german)).space).toBeLessThan(2);

    const reply = page.getByTestId("reply");
    await page.getByTestId("finish").click();
    await expect.poll(async () => (await measure(reply)).space).toBeLessThan(2);
    await page.getByTestId("edit").click();
    await expect(reply).toContainText("all are up now");
    await expect.poll(async () => (await measure(reply)).space).toBeLessThan(2);
  });

  test("keeps its width while streaming, and for a block that fills it", async ({
    page,
  }) => {
    const width = async (id: string) =>
      (await measure(page.getByTestId(id))).width;
    await expect.poll(() => width("update")).toBeLessThan(290);
    expect(await width("reply")).toBe(302);
    expect(await width("block")).toBe(302);
    expect(await width("plain")).toBe(368);

    await page.getByTestId("finish").click();
    await expect.poll(() => width("reply")).toBeLessThan(290);
  });
});
