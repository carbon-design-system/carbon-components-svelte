import { contrastRatio } from "plautus";
import { expect, test } from "./helpers/host";
import { kbdColors } from "./helpers/kbd";
import { parity } from "./helpers/parity";

// `vertical-align: middle` centers on the x-height, about 1.5px below the
// middle of the capitals. Each of these lifts its icon or keys to the cap
// height of the text beside it.
test.describe("inline icons", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/inline-icons.html");
  });

  // A 24px key cap centered on the x-height hangs below a 24px line and
  // makes it 1.88px taller. Centered on the cap height, it fits.
  test("keeps the line height with a key cap", async ({ page }) => {
    // In the fallback font the line is taller; IBM Plex can arrive late.
    const height = await page.getByTestId("kbd").evaluate(async (el) => {
      await document.fonts.ready;
      return el.getBoundingClientRect().height;
    });
    expect(height).toBeLessThan(25);
  });

  // An icon has no baseline of its own (#6696).
  for (const size of ["default", "sm"]) {
    test(`sets keys with an icon and with a letter at one height (${size})`, async ({
      page,
    }) => {
      const keys = page.getByTestId(`kbd-line-${size}`).locator("> .bx--kbd");
      await expect(keys).toHaveCount(3);
      await parity(keys).toHold("aligned", { edge: "top", tolerance: 0.25 });
    });
  }

  // One background for the whole shortcut, at least as wide as it is high.
  test("sets a soft shortcut on one 20px box, centered on the capitals", async ({
    page,
  }) => {
    const boxes = await page
      .getByTestId("kbd-line-soft")
      .evaluate((sentence) => {
        const probe = document.createElement("span");
        probe.style.cssText =
          "display:inline-block;width:0;height:0;vertical-align:0.35em";
        sentence.prepend(probe);
        const middle = probe.getBoundingClientRect().bottom;
        probe.remove();
        return [
          ...sentence.querySelectorAll(
            ".bx--kbd__platform, .bx--kbd > .bx--kbd__key",
          ),
        ].map((box) => {
          const { top, width, height } = box.getBoundingClientRect();
          const tint = getComputedStyle(box, "::after");
          return {
            height,
            wide: width >= 20,
            tint: tint.opacity,
            offset: top + height / 2 - middle,
          };
        });
      });
    expect(boxes).toHaveLength(3);
    for (const { offset, ...box } of boxes) {
      expect.soft(box).toEqual({ height: 20, wide: true, tint: "0.1" });
      expect.soft(Math.abs(offset)).toBeLessThan(0.75);
    }
  });

  test("a soft shortcut on a layer is readable", async ({ page }) => {
    for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
      await page.evaluate((theme) => {
        document.documentElement.setAttribute("theme", theme);
      }, theme);
      const { fill, surface, text } = await kbdColors(
        page.getByTestId("kbd-layer"),
      );
      expect.soft(surface, `${theme} background`).not.toBe(fill);
      expect
        .soft(contrastRatio(text, surface), `${theme} contrast`)
        .toBeGreaterThanOrEqual(4.5);
    }
  });

  test("sets muted keys on the baseline", async ({ page }) => {
    const sentence = page.getByTestId("kbd-muted");
    // The last key, K, is text on every platform.
    const key = sentence.locator(".bx--kbd__key").filter({ visible: true });
    await parity([sentence, key.last()]).toHold("aligned", {
      edge: "baseline",
    });
  });

  for (const size of ["mini", "2xs", "xs"]) {
    test(`centers the AILabel box (${size})`, async ({ page }) => {
      const sentence = page.getByTestId(`ai-label-${size}`);
      await parity([
        sentence,
        sentence.locator(".bx--toggletip-button"),
      ]).toHold("aligned", { edge: "cap-center", tolerance: 1 });
    });
  }

  // Centered on the x-height, the 24px xs box makes a 24px line 1.88px
  // taller.
  test("keeps the line height with an xs AILabel", async ({ page }) => {
    const height = await page
      .getByTestId("ai-label-xs")
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(25);
  });

  test("sets the inline AILabel on the baseline", async ({ page }) => {
    const sentence = page.getByTestId("ai-label-inline");
    await parity([sentence, sentence.locator(".bx--ai-label__text")]).toHold(
      "aligned",
      {
        edge: "baseline",
      },
    );
  });

  for (const density of ["productive", "expressive"]) {
    test(`centers the Card title end icon (${density})`, async ({ page }) => {
      const card = page.getByTestId(`card-${density}`);
      await parity([
        card.locator(".bx--card__title-text-row"),
        card.locator(".bx--card__title-end-icon"),
      ]).toHold("aligned", { edge: "cap-center", tolerance: 1 });
    });
  }

  test("centers the ConfirmModal heading icon", async ({ page }) => {
    await parity([
      page.locator(".bx--modal-header__heading"),
      page.locator(".bx--confirm-modal__heading-icon"),
    ]).toHold("aligned", { edge: "cap-center", tolerance: 1 });
  });

  test("keeps the ConfirmModal icon's gap in right-to-left text", async ({
    page,
  }) => {
    const gap = (dir: string) =>
      page.evaluate((dir) => {
        document.documentElement.dir = dir;
        const heading = document.querySelector(".bx--modal-header__heading");
        const icon = heading
          ?.querySelector(".bx--confirm-modal__heading-icon")
          ?.getBoundingClientRect();
        const text = [...(heading?.childNodes ?? [])].find(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (!icon || !text) return null;
        const range = document.createRange();
        range.selectNodeContents(text);
        const box = range.getBoundingClientRect();
        return dir === "rtl" ? icon.left - box.right : box.left - icon.right;
      }, dir);
    expect(await gap("rtl")).toBeCloseTo((await gap("ltr")) ?? 0, 0);
  });
});
