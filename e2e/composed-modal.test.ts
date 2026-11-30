import { expect, test } from "./helpers/host";
import { animationsFinished } from "./helpers/timers";

test.describe("ComposedModal", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/composed-modal.html");
  });

  test("does not show content when closed", async ({ page }) => {
    const modal = page.locator(".bx--modal");
    await expect(modal).not.toHaveClass(/is-visible/);
  });

  test("shows content when opened", async ({ page }) => {
    await page.getByTestId("open-modal").click();

    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);
    await expect(page.getByTestId("modal-body")).toHaveText("Modal content");
  });

  test("focuses a select that mounts in the update that opens the modal", async ({
    page,
  }) => {
    await page.goto("/composed-modal.html?select-on-open");
    await page.getByTestId("open-modal").click();

    await expect(page.getByTestId("modal-select")).toBeFocused();
  });

  test("closes when close button is clicked", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);

    await page.getByTestId("close-modal").click();
    await expect(page.locator(".bx--modal")).not.toHaveClass(/is-visible/);
  });

  test("draws the close icon at 20px", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    // The icon sits in Button's icon slot, whose rule sized it at 16px.
    const icon = page
      .getByRole("button", { name: "Close", exact: true })
      .locator("svg");
    await expect(icon).toHaveCSS("width", "20px");
    await expect(icon).toHaveCSS("height", "20px");
  });

  test("closes with a programmatic trigger when open is set false", async ({
    page,
  }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);

    // The footer "Close" sets `open = false` from app code (not a built-in
    // close affordance).
    await page.getByTestId("close-modal").click();

    await expect(page.locator(".bx--modal")).not.toHaveClass(/is-visible/);
    // The deferred `close` dispatch reports the "programmatic" trigger.
    await expect(page.getByTestId("close-events")).toHaveText("programmatic");
  });

  test("closes when Escape is pressed", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);
    await animationsFinished(page);

    await page.getByTestId("modal-primary-focus").focus();
    await page.keyboard.press("Escape");
    await expect(page.locator(".bx--modal")).not.toHaveClass(/is-visible/);
  });

  test("primary focus element is focusable when opened", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);

    const primaryFocus = page.getByTestId("modal-primary-focus");
    await primaryFocus.focus();
    await expect(primaryFocus).toBeFocused();
  });

  test("does not close when mousedown inside modal and mouseup outside", async ({
    page,
  }) => {
    await page.goto("/composed-modal.html?passive");
    await page.getByTestId("open-modal").click();
    const modal = page.locator(".bx--modal");
    await expect(modal).toHaveClass(/is-visible/);

    const container = page.locator(".bx--modal-container");
    const containerBox = await container.boundingBox();
    const modalBox = await modal.boundingBox();
    if (containerBox == null || modalBox == null) {
      throw new Error("expected modal container and modal bounding boxes");
    }

    // mousedown inside the modal container, then mouseup on the backdrop
    await page.mouse.move(
      containerBox.x + containerBox.width / 2,
      containerBox.y + containerBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(modalBox.x + 5, modalBox.y + 5);
    await page.mouse.up();

    await expect(modal).toHaveClass(/is-visible/);
  });

  test("stays open on a backdrop click by default", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    const modal = page.locator(".bx--modal");
    await expect(modal).toHaveClass(/is-visible/);

    const modalBox = await modal.boundingBox();
    if (modalBox == null) {
      throw new Error("expected modal bounding box");
    }

    await page.mouse.click(modalBox.x + 5, modalBox.y + 5);
    await expect(modal).toHaveClass(/is-visible/);
    await expect(page.getByTestId("close-events")).toHaveText("");
  });

  test("closes on a backdrop click without a ModalFooter", async ({ page }) => {
    await page.goto("/composed-modal.html?passive");
    await page.getByTestId("open-modal").click();
    const modal = page.locator(".bx--modal");
    await expect(modal).toHaveClass(/is-visible/);

    const modalBox = await modal.boundingBox();
    if (modalBox == null) {
      throw new Error("expected modal bounding box");
    }

    // click directly on the backdrop (outside the container)
    await page.mouse.click(modalBox.x + 5, modalBox.y + 5);
    await expect(modal).not.toHaveClass(/is-visible/);
    await expect(page.getByTestId("close-events")).toHaveText("outside-click");
  });

  test("does not close when clicking a native select inside the modal (#3710)", async ({
    page,
  }) => {
    await page.goto("/composed-modal.html?passive");
    await page.getByTestId("open-modal").click();
    const modal = page.locator(".bx--modal");
    await expect(modal).toHaveClass(/is-visible/);

    const select = page.getByTestId("modal-select");
    await select.click();
    // Chromium fires a second, unpaired `mouseup` on a native <select> when its
    // (browser-native, not in the DOM) options popup closes — confirmed via
    // direct event instrumentation: mousedown -> mouseup -> click -> mouseup.
    // That extra mouseup is racy to trigger organically through a plain click
    // in headless mode, so dispatch it directly for a deterministic test.
    await select.evaluate((el) => {
      el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    });

    await expect(modal).toHaveClass(/is-visible/);
  });

  test("traps focus with Tab", async ({ page }) => {
    await page.getByTestId("open-modal").click();
    await expect(page.locator(".bx--modal")).toHaveClass(/is-visible/);

    const primaryFocus = page.getByTestId("modal-primary-focus");
    const select = page.getByTestId("modal-select");
    const footerClose = page.getByTestId("close-modal");
    const headerClose = page.locator(".bx--modal-close");

    // ComposedModal moves focus in a transitionend handler; wait for that
    // before sending Tab so we do not race parallel updates.
    await expect
      .poll(
        () => primaryFocus.evaluate((el) => el === document.activeElement),
        { timeout: 10_000 },
      )
      .toBeTruthy();

    await page.keyboard.press("Tab");
    await expect(select).toBeFocused({ timeout: 10_000 });

    await page.keyboard.press("Tab");
    await expect(footerClose).toBeFocused({ timeout: 10_000 });

    await page.keyboard.press("Tab");
    await expect(headerClose).toBeFocused({ timeout: 10_000 });

    await page.keyboard.press("Tab");
    await expect(primaryFocus).toBeFocused({ timeout: 10_000 });
  });
});
