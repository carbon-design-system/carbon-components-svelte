import { expect, test } from "./helpers/host";

test.describe("a narrow PageHeader", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/page-header-narrow.html");
  });

  test("stacks two actions at the full width", async ({ page }) => {
    const [first, second] = await page
      .getByTestId("actions")
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const { left, width, top, bottom } = button.getBoundingClientRect();
          return { left, width, top, bottom };
        }),
      );
    expect(first.width).toBe(288);
    expect(second).toMatchObject({ left: first.left, width: first.width });
    expect(second.top).toBeGreaterThanOrEqual(first.bottom);
  });

  test("breaks a title that is one long word", async ({ page }) => {
    const { scrollWidth, clientWidth } = await page
      .getByTestId("long-word")
      .evaluate((el) => ({
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      }));
    expect(scrollWidth).toBe(clientWidth);
  });
});
