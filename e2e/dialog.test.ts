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

  // Done closes the Dialog and the Modal under it together, and each
  // returns focus. A modal <dialog> keeps the page inert while it fades,
  // and a closed one can keep focus until the browser moves it; either
  // way the Modal, closing with no transition, must still get focus back
  // to its opener. Reduced motion closes the Dialog at once.
  test.describe("with the Modal's close instant", () => {
    test.use({ timing: { instant: 'dialog "Host"' } });
    for (const motion of ["no-preference", "reduce"] as const) {
      test(`closing a Dialog and the Modal under it returns focus to the Modal's opener (${motion} motion)`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: motion });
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
    }
  });
});
