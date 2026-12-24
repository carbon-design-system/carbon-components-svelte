import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ChatApproval", () => {
  test("the focus goes to the line that stays, and Tab to Undo", async ({
    page,
  }) => {
    await page.goto("/chat-approval.html");
    const change = page.getByTestId("change");
    await parity(page).toHold("axe", { include: "#app" });

    // A press right after the question appears doesn't count.
    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );
    await change.getByRole("button", { name: "Raise the limit" }).focus();
    await page.keyboard.press("Enter");
    const line = change.locator(".bx--chat-approval__line");
    await expect(line).toBeFocused();
    await expect(line).toContainText("Raising the limit on ten nodes");

    await page
      .getByTestId("finish")
      .evaluate((el) => (el as HTMLElement).click());
    await expect(line).toContainText("Allowed by you at 14:10.");
    await expect(line).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("Tab");
    await expect(change.getByRole("button", { name: "Undo" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      change.getByRole("group", {
        name: "Raise the memory limit of granite-inference?",
      }),
    ).toBeFocused();
  });
});
