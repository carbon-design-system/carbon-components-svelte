import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ProgressIndicator flush", () => {
  test("scrolls the open step into view in a narrow row", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto("/progress-indicator-flush.html");
    await expect(page.locator("#pods")).toBeInViewport({ ratio: 1 });

    await page.goto("/progress-indicator-flush.html?rtl");
    await expect(page.locator("#pods")).toBeInViewport({ ratio: 1 });

    const list = page.getByRole("list");
    expect(
      await list.evaluate((node) => node.scrollWidth > node.clientWidth),
    ).toBe(true);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });

  test("scrolls to the step that a click opens", async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 600 });
    await page.goto("/progress-indicator-flush.html");
    await expect(page.locator("#pods")).toBeInViewport({ ratio: 1 });

    // A real click would scroll to the step first.
    const open = (id: string) =>
      page
        .locator(`#${id} button`)
        .evaluate((node: HTMLButtonElement) => node.click());
    await open("build");
    await expect(page.locator("#build")).toBeInViewport({ ratio: 1 });
    await open("drill");
    await expect(page.locator("#drill")).toBeInViewport({ ratio: 1 });
  });

  test("keeps the open step in view when the row gets narrower", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 600 });
    await page.goto("/progress-indicator-flush.html");
    await expect(page.locator("#pods")).toBeInViewport({ ratio: 1 });

    await page.setViewportSize({ width: 420, height: 600 });
    await expect(page.locator("#pods")).toBeInViewport({ ratio: 1 });
  });

  for (const query of ["sizes&invalid", "sizes&vertical&shown=tests"]) {
    test(`has no detectable accessibility violations (${query})`, async ({
      page,
    }) => {
      await page.goto(`/progress-indicator-flush.html?${query}`);
      await expect(page.getByTestId("shown")).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
