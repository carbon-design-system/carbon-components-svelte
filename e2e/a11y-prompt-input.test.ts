import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("PromptInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/prompt-input.html");
    const field = page.getByRole("textbox", { name: "Message" });
    await expect(field).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    // What the assistant can see, a chip, a stop button and a message over the limit, in Gray 100.
    await field.evaluate((node) => {
      const transfer = new DataTransfer();
      transfer.items.add(
        new File(["x"], "screenshot.png", { type: "image/png" }),
      );
      node.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: transfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await expect(page.locator(".bx--prompt-input__chip-name")).toHaveText(
      "screenshot.png",
    );
    await page.getByTestId("context").click();
    await field.fill("x".repeat(240));
    await page.getByTestId("stream").click();
    await page.evaluate(() =>
      document.documentElement.setAttribute("theme", "g100"),
    );
    // Colors fade between themes, and axe would read them mid-way.
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    await parity(page).toHold("axe", { include: "#app" });
  });
});
