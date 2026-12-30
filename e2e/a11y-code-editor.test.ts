import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("CodeEditor a11y", () => {
  for (const [name, width] of [
    ["wide", 1000],
    ["narrow", 390],
  ] as const) {
    test(`has no detectable accessibility violations, ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/code-editor.html");
      await page.getByRole("button", { name: "Go to 17" }).click();
      await expect(page.getByTestId("caret")).toHaveText("17:40");
      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
