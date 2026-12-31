import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const distanceFromEnd = (log: Locator) =>
  log.evaluate(
    (node) => node.scrollHeight - node.scrollTop - node.clientHeight,
  );

test.describe("ChatLog", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/chat.html");
  });

  test("starts at the latest message", async ({ page }) => {
    expect(await distanceFromEnd(page.getByTestId("log"))).toBeLessThan(2);
  });

  test("keeps a new message in view while at the end", async ({ page }) => {
    await page.getByTestId("add").click();

    const log = page.getByTestId("log");
    await expect(log.getByText("Message 31")).toBeVisible();
    await expect.poll(() => distanceFromEnd(log)).toBeLessThan(2);
  });

  test("stays at the end when a message grows without a DOM change", async ({
    page,
  }) => {
    const log = page.getByTestId("log");
    // Stands in for a web font or an image that loads after mount.
    await log
      .locator(".bx--chat-message__bubble")
      .last()
      .evaluate((node) => {
        (node as HTMLElement).style.paddingBottom = "80px";
      });

    await expect.poll(() => distanceFromEnd(log)).toBeLessThan(2);
  });

  // The log's own scroll to the end fires its scroll event a frame later.
  // Content that grows before that event, as a font or an image can, must
  // not read as the reader scrolling away.
  test("stays at the end when a message grows before the log's scroll lands", async ({
    page,
  }) => {
    const log = page.getByTestId("log");
    await page.getByTestId("add").evaluate(async (add) => {
      (add as HTMLButtonElement).click();
      // Svelte and the log's MutationObserver each answer in a microtask.
      for (let i = 0; i < 20; i++) await Promise.resolve();
      const bubbles = document.querySelectorAll<HTMLElement>(
        "[data-testid=log] .bx--chat-message__bubble",
      );
      bubbles[bubbles.length - 1].style.paddingBottom = "80px";
    });

    await expect(log.getByText("Message 31")).toBeVisible();
    await expect.poll(() => distanceFromEnd(log)).toBeLessThan(2);
  });

  test("holds the wheel only while it has something to scroll", async ({
    page,
  }) => {
    const log = page.getByTestId("log");
    const overscroll = () =>
      log.evaluate((node) => getComputedStyle(node).overscrollBehaviorY);
    await expect.poll(overscroll).toBe("contain");

    // Chromium stops the wheel at a `contain` box even when it can't
    // scroll, so the page around a log that fits would never move.
    await log.evaluate((node) => {
      (node as HTMLElement).style.flex = "none";
      (node as HTMLElement).style.height = `${node.scrollHeight + 100}px`;
    });
    await expect.poll(overscroll).toBe("auto");
  });

  test("leaves the scroll alone while reading back", async ({ page }) => {
    const log = page.getByTestId("log");
    await log.evaluate((node) => {
      node.scrollTop = 0;
      node.dispatchEvent(new Event("scroll"));
    });

    await page.getByTestId("add").click();
    await expect(log.getByText("Message 31")).toBeAttached();

    expect(await log.evaluate((node) => node.scrollTop)).toBe(0);
  });

  test("brings a message I send into view while reading back", async ({
    page,
  }) => {
    const log = page.getByTestId("log");
    await log.evaluate((node) => {
      node.scrollTop = 0;
      node.dispatchEvent(new Event("scroll"));
    });

    await page.getByTestId("send").click();

    await expect.poll(() => distanceFromEnd(log)).toBeLessThan(2);
  });

  for (const from of [0, 200]) {
    test(`keeps the reader's place when older messages load (from ${from}px)`, async ({
      page,
    }) => {
      const log = page.getByTestId("log");
      await log.evaluate((node, top) => {
        node.scrollTop = top;
        node.dispatchEvent(new Event("scroll"));
      }, from);
      const place = () =>
        log
          .getByText("Message 5", { exact: true })
          .evaluate(
            (node) =>
              node.getBoundingClientRect().top -
              (node.closest("[role=log]")?.getBoundingClientRect().top ?? 0),
          );
      const before = await place();

      await page.getByTestId("older").click();
      await expect(log.getByText("Older 20")).toBeAttached();

      const moved = async () => Math.abs((await place()) - before);
      await expect.poll(moved).toBeLessThanOrEqual(1);
    });
  }

  test("has no detectable accessibility violations", async ({ page }) => {
    await parity(page).toHold("axe", { include: '[data-testid="log"]' });
  });

  for (const from of ["them", "me"]) {
    test(`actions don't make a message narrower (from ${from})`, async ({
      page,
    }) => {
      const box = async (id: string, part: string) => {
        const found = await page
          .getByTestId(`${from}-${id}`)
          .locator(`.bx--chat-message__${part}`)
          .boundingBox();
        if (!found) throw new Error(`no ${part} in ${id}`);
        return found;
      };
      const { width } = await box("0", "bubble");
      expect((await box("1", "bubble")).width).toBe(width);
      expect((await box("4", "bubble")).width).toBe(width);

      const bubble = await box("4", "bubble");
      const actions = await box("4", "actions");
      expect(actions.y).toBeGreaterThanOrEqual(bubble.y + bubble.height);
      // Beside a short message.
      expect((await box("short", "actions")).y).toBe(
        (await box("short", "bubble")).y,
      );
    });
  }

  test("a menu in a log that has scrolled opens at its button", async ({
    page,
  }) => {
    await page.goto("/chat.html?menu");
    const button = page.getByTestId("log").locator(".bx--overflow-menu");
    await button.click();
    const item = page.getByRole("menuitem", { name: "Copy" });
    await expect(item).toBeVisible();
    const from = await button.boundingBox();
    const to = await item.boundingBox();
    if (!from || !to) throw new Error("not drawn");
    expect(Math.abs(to.y - (from.y + from.height))).toBeLessThanOrEqual(1);
  });

  test("takes no space for a meta slot that renders nothing", async ({
    page,
  }) => {
    const meta = page.getByTestId("no-meta").locator(".bx--chat-message__meta");
    await expect(meta).toBeAttached();
    await expect(meta).toBeHidden();
  });
});
