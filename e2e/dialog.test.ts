import { expect, test } from "./helpers/host";

test.describe("Dialog", { tag: "@webkit" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dialog.html");
  });

  test("opens as a modal, moves focus inside, and dispatches an open event", async ({
    page,
  }) => {
    await page.getByTestId("open-modal").click();

    const dialog = page.getByTestId("modal-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveClass(/bx--dialog--modal/);
    await expect(page.getByTestId("modal-focus-target")).toBeFocused();
    await expect(page.getByTestId("modal-open-count")).toHaveText("1");
  });

  test("closes the modal on Escape with escape-key trigger and restores focus", async ({
    page,
  }) => {
    const opener = page.getByTestId("open-modal");
    await opener.click();
    await expect(page.getByTestId("modal-dialog")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByTestId("modal-dialog")).toBeHidden();
    await expect(page.getByTestId("modal-close-count")).toHaveText("1");
    await expect(page.getByTestId("modal-close-trigger")).toHaveText(
      "escape-key",
    );
    await expect(opener).toBeFocused();
  });

  test("focuses returnFocusTo on close, over the opener the browser restores", async ({
    page,
  }) => {
    await page.getByTestId("open-return").click();
    await expect(page.getByTestId("return-dialog")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("return-dialog")).toBeHidden();
    await expect(page.getByTestId("return-target")).toBeFocused();

    await page.getByTestId("open-return").click();
    await page.getByTestId("return-close-button").click();
    await expect(page.getByTestId("return-dialog")).toBeHidden();
    await expect(page.getByTestId("return-target")).toBeFocused();
  });

  test("closes with close-button trigger via form method=dialog", async ({
    page,
  }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.getByTestId("modal-dialog")).toBeVisible();

    await page.getByTestId("modal-close-button").click();

    await expect(page.getByTestId("modal-dialog")).toBeHidden();
    await expect(page.getByTestId("modal-close-trigger")).toHaveText(
      "close-button",
    );
  });

  test("opens non-modally without a backdrop that blocks the rest of the page", async ({
    page,
  }) => {
    await page.getByTestId("open-non-modal").click();

    const dialog = page.getByTestId("non-modal-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).not.toHaveClass(/bx--dialog--modal/);

    // A modal backdrop would intercept pointer events and fail this click.
    await page.getByTestId("outside-button").click();
  });

  // Done closes the Dialog and the Modal under it together. The Dialog
  // holds focus while it fades out, outside the Modal; unless that counts
  // as free, a Modal that closes with no transition skips its restore and
  // focus is lost.
  test("closing a Dialog and the Modal under it returns focus to the Modal's opener", async ({
    page,
  }) => {
    await page.addStyleTag({
      content:
        ".bx--modal, .bx--modal .bx--modal-container { transition: none !important; }",
    });
    const opener = page.getByTestId("open-host");
    await opener.click();
    await page.getByTestId("open-stacked").click();
    await expect(
      page.getByRole("dialog", { name: "Stacked dialog" }),
    ).toBeVisible();
    await page.getByTestId("stacked-done").click();

    await expect(page.locator(".bx--modal.is-visible")).toHaveCount(0);
    await expect(
      page.getByRole("dialog", { name: "Stacked dialog" }),
    ).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("PROBE focus log for the stacked close", async ({ page }) => {
    await page.addStyleTag({
      content:
        ".bx--modal, .bx--modal .bx--modal-container { transition: none !important; }",
    });
    await page.getByTestId("open-host").click();
    const afterHost = await page.evaluate(() => `${document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName} reduce=${matchMedia("(prefers-reduced-motion: reduce)").matches}`);
    await page.getByTestId("open-stacked").click();
    const afterStacked = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName);
    console.log(`PROBE2 afterHost=${afterHost} afterStacked=${afterStacked}`);
    await page.evaluate(() => {
      const t0 = performance.now();
      const log: string[] = [];
      (window as unknown as { __log: string[] }).__log = log;
      const n = (el: EventTarget | null) =>
        el instanceof Element
          ? `${el.tagName.toLowerCase()}[${el.getAttribute("data-testid") ?? [...el.classList].slice(0, 2).join(".")}]`
          : String(el);
      let modal = "?";
      try {
        modal = String(document.querySelector("dialog")?.matches(":modal"));
      } catch (e) {
        modal = `throws ${e}`;
      }
      log.push(
        `:modal support ${modal}; dialogs open ${document.querySelectorAll("dialog[open]").length}`,
      );
      document.addEventListener(
        "focusin",
        (e) =>
          log.push(
            `${Math.round(performance.now() - t0)} focusin ${n(e.target)}`,
          ),
        true,
      );
      document.addEventListener(
        "focusout",
        (e) =>
          log.push(
            `${Math.round(performance.now() - t0)} focusout ${n(e.target)}`,
          ),
        true,
      );
      for (const d of document.querySelectorAll("dialog"))
        d.addEventListener("close", () =>
          log.push(
            `${Math.round(performance.now() - t0)} close event; active=${n(document.activeElement)}`,
          ),
        );
      const orig = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function (...a) {
        log.push(
          `${Math.round(performance.now() - t0)} focus() on ${n(this)} inert=${!!this.closest("[inert]")}`,
        );
        return orig.apply(this, a);
      };
    });
    await page.getByTestId("stacked-done").click();
    await page.waitForTimeout(1000);
    const out = await page.evaluate(() => [
      ...(window as unknown as { __log: string[] }).__log,
      `end active=${document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName}`,
    ]);
    console.log(`PROBE ${navigator.userAgent}\n${out.join("\n")}`);
  });
});
