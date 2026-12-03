import { expect, test } from "./helpers/host";

test.describe("Modal under a prompt", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/modal-prompt.html");
  });

  // Discard closes the prompt and the modal under it together. A modal
  // whose close runs no transition returns focus at once, while focus is
  // still on the closing prompt; that focus must count as free, or the
  // modal keeps it, the prompt then aims it into the hidden modal, and it
  // drops to <body>.
  test("Discard returns focus to the opener when the modal closes without a transition", async ({
    page,
  }) => {
    await page.addStyleTag({
      content:
        ".bx--modal:not(.bx--modal--danger), .bx--modal:not(.bx--modal--danger) .bx--modal-container { transition: none !important; }",
    });
    await page.getByRole("button", { name: "Edit profile" }).click();
    await expect(
      page.getByRole("dialog", { name: "Edit profile" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Discard" }).click();

    await expect(page.locator(".bx--modal.is-visible")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit profile" }),
    ).toBeFocused();
  });
});
