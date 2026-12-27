import { expect, test } from "./helpers/host";

test.describe("SessionStorage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/session-storage.html");
  });

  test("persists across page reload", async ({ page }) => {
    await page.getByTestId("value-input").fill("survives-reload");
    await page.reload();

    await expect(page.getByTestId("display-value")).toHaveText(
      "survives-reload",
    );
  });
});
