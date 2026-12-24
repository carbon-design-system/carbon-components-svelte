import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ChatSteps a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/chat-steps.html");
    const done = page.getByTestId("done");
    await done.getByRole("button", { name: /^Read the events/ }).click();
    await done.getByRole("button", { name: /^Read 12 runbooks/ }).click();
    await expect(done.getByText("ingress", { exact: true })).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });
});
