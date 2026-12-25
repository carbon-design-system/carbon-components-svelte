import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/** How far the top of a message is from the top of the log. */
const top = (page: Page, id: string) =>
  page
    .getByTestId(id)
    .evaluate(
      (el) =>
        el.getBoundingClientRect().top -
        document.querySelector("[data-testid=log]")!.getBoundingClientRect()
          .top,
    );

const distanceFromEnd = (page: Page) =>
  page
    .getByTestId("log")
    .evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);

const ask = async (page: Page, text: string) => {
  await page.getByTestId("composer").fill(text);
  await page.keyboard.press("Enter");
};

/** Let the answer grow by some sentences, one in each frame. */
const answer = (page: Page, sentences: number) =>
  page.getByTestId("answer").evaluate(async (button, count) => {
    for (let i = 0; i < count; i++) {
      (button as HTMLButtonElement).click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }, sentences);

const latest = (page: Page) =>
  page.getByRole("button", { name: "Jump to latest" });

test.describe('ChatLog with follow="question"', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await page.goto("/chat-plain.html?answer&turns=3");
  });

  test("a sent question goes to the top and stays there while the answer grows", async ({
    page,
  }) => {
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await expect.poll(() => top(page, "sent-0")).toBeCloseTo(16, 0);
    await expect(latest(page)).toHaveCount(0);
    const place = await top(page, "sent-0");

    // Also when the answer is a line longer than the log, where the log is
    // as far down as it goes.
    for (const sentences of [1, 3, 8, 1, 1, 1, 10]) {
      await answer(page, sentences);
      expect(await top(page, "sent-0")).toBe(place);
    }
    await expect(latest(page)).toBeVisible();
    await expect(page.getByTestId("at-latest")).toHaveText("false");
  });

  test("the question stays at the top when the log gets another height", async ({
    page,
  }) => {
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await answer(page, 2);
    for (const height of [900, 500]) {
      await page.setViewportSize({ width: 800, height });
      await expect.poll(() => top(page, "sent-0")).toBeCloseTo(16, 0);
    }
  });

  test("the end stays in view when the log gets lower", async ({ page }) => {
    const hidden = () =>
      page.getByTestId("log").evaluate((log) => {
        const last = log.querySelector("ol > :last-child")!;
        return (
          last.getBoundingClientRect().bottom -
          log.getBoundingClientRect().bottom
        );
      });
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await answer(page, 5);
    expect(await hidden()).toBeLessThan(0);

    await page.setViewportSize({ width: 800, height: 330 });
    await expect.poll(() => top(page, "sent-0")).toBeLessThan(0);
    expect(await hidden()).toBeLessThanOrEqual(0);

    // An end that is out of view stays there.
    await answer(page, 10);
    const place = await top(page, "sent-0");
    await page.setViewportSize({ width: 800, height: 300 });
    await page.waitForTimeout(100);
    expect(await top(page, "sent-0")).toBe(place);
  });

  test("an edge with more behind it fades, not under the focus ring", async ({
    page,
  }) => {
    const log = page.getByTestId("log");
    const faded = () =>
      log.evaluate((el) =>
        ["::before", "::after"].map(
          (edge) => getComputedStyle(el, edge).opacity === "1",
        ),
      );
    const scrollTo = (part: number) =>
      log.evaluate((el, by) => {
        el.scrollTop = (el.scrollHeight - el.clientHeight) * by;
      }, part);

    for (const [part, above, below] of [
      [0, false, true],
      [0.5, true, true],
      [1, true, false],
      [0.5, true, true],
    ] as const) {
      await scrollTo(part);
      await expect.poll(faded).toEqual([above, below]);
    }

    await page.keyboard.press("Tab");
    await log.focus();
    await expect.poll(faded).toEqual([false, false]);
  });

  test("the answer to a very long question has half of the log", async ({
    page,
  }) => {
    await ask(page, "A long text to check for mistakes. ".repeat(80));
    const { bottom, half } = await page.getByTestId("sent-0").evaluate((el) => {
      const log = document.querySelector("[data-testid=log]")!;
      return {
        bottom:
          el.getBoundingClientRect().bottom - log.getBoundingClientRect().top,
        half: log.clientHeight / 2,
      };
    });
    expect(Math.abs(bottom - half - 16)).toBeLessThanOrEqual(1);
  });

  test("a reader who scrolls keeps their place", async ({ page }) => {
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await answer(page, 20);
    // The end, too: reading down to it doesn't make the log follow it.
    for (const to of ["end", "start"]) {
      const place = await page
        .getByTestId("log")
        .evaluate(async (el, where) => {
          el.scrollTop = where === "end" ? el.scrollHeight : 100;
          await new Promise((resolve) => setTimeout(resolve, 50));
          return el.scrollTop;
        }, to);
      await answer(page, 5);
      const now = await page.getByTestId("log").evaluate((el) => el.scrollTop);
      expect(Math.abs(now - place)).toBeLessThanOrEqual(1);
    }
  });

  test("the button goes to the end and follows it until the reader scrolls up", async ({
    page,
  }) => {
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await answer(page, 25);
    await latest(page).click();
    // The end moves while the log glides to it.
    await answer(page, 5);
    await expect.poll(() => distanceFromEnd(page)).toBeLessThan(2);
    await expect(latest(page)).toHaveCount(0);
    await expect(page.getByTestId("log")).toBeFocused();

    await answer(page, 5);
    expect(await distanceFromEnd(page)).toBeLessThan(2);

    await page.keyboard.press("PageUp");
    await expect(latest(page)).toBeVisible();
    const before = await distanceFromEnd(page);
    await answer(page, 5);
    expect(await distanceFromEnd(page)).toBeGreaterThan(before);
  });

  test("the button jumps with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ask(page, "Is it safe to raise the limit on all nodes?");
    await answer(page, 25);
    await latest(page).evaluate((el) => (el as HTMLElement).click());
    expect(await distanceFromEnd(page)).toBeLessThan(2);
  });

  test("a conversation that loads later starts at its end", async ({
    page,
  }) => {
    await page.goto("/chat-plain.html?answer&turns=3&late");
    await expect(page.getByTestId("answer-next")).toBeVisible();
    await expect.poll(() => distanceFromEnd(page)).toBeLessThan(2);
  });

  for (const dir of ["ltr", "rtl"])
    test(`the button is above the end of the composer (${dir})`, async ({
      page,
    }) => {
      await page.goto(`/chat-plain.html?answer&turns=3&dir=${dir}`);
      const log = page.getByTestId("log");
      await log.evaluate((el) => {
        el.scrollTop = 0;
      });
      const button = (await latest(page).boundingBox())!;
      const composer = (await page.locator(".bx--prompt-input").boundingBox())!;
      expect([button.width, button.height]).toEqual([40, 40]);
      if (dir === "rtl") expect(button.x).toBe(composer.x);
      else expect(button.x + button.width).toBe(composer.x + composer.width);
      expect(composer.y - button.y - button.height).toBe(8);
      expect(await log.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
        0,
      );
      await parity(page).toHold("axe", { include: "#app" });
    });
});
