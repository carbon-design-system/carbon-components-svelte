import { expect, test } from "./helpers/host";

test.describe("ProgressIndicator", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/progress-indicator.html");
  });

  test("renders progress indicator", async ({ page }) => {
    await expect(page.getByTestId("progress-indicator")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /First step/ }),
    ).toBeVisible();
  });

  test("displays all steps", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /First step/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Second step/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Third step/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Fourth step/ }),
    ).toBeVisible();
  });

  test("clicking step navigates to it", async ({ page }) => {
    await page.getByRole("button", { name: /Third step/ }).click();
    await expect(page.getByTestId("current-index")).toHaveAttribute(
      "data-current",
      "2",
    );
  });

  test("shows the same focus outline on unclickable and clickable steps", async ({
    page,
  }) => {
    const outlineOf = (locator: ReturnType<typeof page.getByRole>) =>
      locator.evaluate((el) => getComputedStyle(el).outline);

    // First step is current, so it's unclickable; second step is complete
    // and not current, so it's clickable.
    const currentStep = page.getByRole("button", { name: /First step/ });
    const clickableStep = page.getByRole("button", { name: /Second step/ });

    await currentStep.focus();
    const currentOutline = await outlineOf(currentStep);
    expect(currentOutline).not.toContain("none");

    await clickableStep.focus();
    const clickableOutline = await outlineOf(clickableStep);
    expect(clickableOutline).not.toContain("none");

    expect(clickableOutline).toBe(currentOutline);
  });

  test("leaves room for the focus ring beside a vertical step's label", async ({
    page,
  }) => {
    const step = page
      .getByTestId("progress-indicator-vertical")
      .getByRole("button", { name: /Join and convert/ });
    const gap = await step.evaluate((button) => {
      const label = button.querySelector(".bx--progress-label");
      if (!label) throw new Error("no label");
      return (
        button.getBoundingClientRect().right -
        label.getBoundingClientRect().right
      );
    });
    expect(gap).toBeGreaterThan(2);
  });

  test.describe("spaceEqually in a narrow container", () => {
    test("keeps every step inside the container", async ({ page }) => {
      const container = page.getByTestId("progress-indicator-narrow");
      const right = await container.evaluate(
        (node) => node.getBoundingClientRect().right,
      );
      const stepRights = await container
        .locator(".bx--progress-step")
        .evaluateAll((steps) =>
          steps.map((step) => step.getBoundingClientRect().right),
        );
      expect(stepRights).toHaveLength(4);
      for (const stepRight of stepRights) {
        expect(stepRight).toBeLessThanOrEqual(right);
      }
    });
  });
});

test("a vertical step's secondary label sits right below its label", async ({
  page,
}) => {
  await page.goto("/progress-indicator.html");
  const step = page.getByTestId("progress-indicator-vertical").locator("li");
  const label = await step.locator(".bx--progress-label").first().boundingBox();
  const optional = await step
    .locator(".bx--progress-optional")
    .first()
    .boundingBox();
  if (!label || !optional) throw new Error("no labels");
  expect(optional.y - (label.y + label.height)).toBe(2);
});

test("a horizontal step's secondary label stays inside the indicator bounds", async ({
  page,
}) => {
  await page.goto("/progress-indicator.html");
  const indicator = page.getByTestId("progress-indicator-horizontal-secondary");
  const indicatorBox = await indicator.boundingBox();
  const optionalBox = await indicator
    .locator(".bx--progress-optional")
    .first()
    .boundingBox();
  if (!indicatorBox || !optionalBox) throw new Error("no bounds");
  expect(optionalBox.y + optionalBox.height).toBeLessThanOrEqual(
    indicatorBox.y + indicatorBox.height,
  );
});
