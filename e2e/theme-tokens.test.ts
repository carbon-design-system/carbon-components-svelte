import { expect, test } from "./helpers/host";

test.describe("Theme tokens on contextual tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/theme-tokens.html");
    await expect(page.getByTestId("tile")).toBeVisible();
  });

  test("layer-01 and field-01 restyle components outside a Layer", async ({
    page,
  }) => {
    await expect(page.getByTestId("tile")).toHaveCSS(
      "background-color",
      "rgb(255, 0, 0)",
    );
    await expect(page.getByLabel("Field")).toHaveCSS(
      "background-color",
      "rgb(0, 128, 0)",
    );
  });

  test("button-primary-text leaves other buttons alone", async ({ page }) => {
    const create = page.getByRole("button", { name: "Create" });
    await expect(create).toHaveCSS("color", "rgb(22, 22, 22)");
    await create.hover();
    await expect(create).toHaveCSS("color", "rgb(22, 22, 22)");
    await expect(page.getByRole("button", { name: "Delete" })).toHaveCSS(
      "color",
      "rgb(255, 255, 255)",
    );
  });

  test("button-primary-text restyles what else stands on the brand color", async ({
    page,
  }) => {
    const dark = "rgb(22, 22, 22)";
    await expect(page.getByText("2 selected")).toHaveCSS("color", dark);
    await expect(page.getByRole("button", { name: "Download" })).toHaveCSS(
      "color",
      dark,
    );
    await expect(page.getByRole("button", { name: "Remove" })).toHaveCSS(
      "color",
      "rgb(255, 255, 255)",
    );
    await page.getByLabel("Start").click();
    await expect(
      page.locator(".bx--date-picker__day--selected").first(),
    ).toHaveCSS("color", dark);
  });

  test("text-placeholder restyles field placeholders", async ({ page }) => {
    for (const label of ["Field", "Tags"]) {
      const color = await page
        .getByLabel(label)
        .evaluate((el) => getComputedStyle(el, "::placeholder").color);
      expect.soft(color, label).toBe("rgb(0, 0, 255)");
    }
  });
});
