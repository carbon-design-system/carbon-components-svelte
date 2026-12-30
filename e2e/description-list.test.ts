import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("a summary holds every detail to the right edge, past a wrapping term", async ({
  page,
}) => {
  await page.goto("/description-list.html");
  const list = page.getByTestId("summary");
  const box = await list.boundingBox();
  const rights = await list
    .locator("dd")
    .evaluateAll((nodes) =>
      nodes.map((node) => Math.round(node.getBoundingClientRect().right)),
    );

  expect(new Set(rights).size).toBe(1);
  expect(rights[0]).toBe(Math.round((box?.x ?? 0) + (box?.width ?? 0)));

  const long = list.locator("dt").nth(1);
  const lineHeight = await long.evaluate((node) =>
    Number.parseFloat(getComputedStyle(node).lineHeight),
  );
  expect((await long.boundingBox())?.height).toBeGreaterThan(lineHeight);
});

test("a long term doesn't move its detail out of the column", async ({
  page,
}) => {
  await page.goto("/description-list.html");
  const starts = await page
    .getByTestId("horizontal")
    .locator("dd")
    .evaluateAll((nodes) =>
      nodes.map((node) => Math.round(node.getBoundingClientRect().left)),
    );
  expect(starts).toHaveLength(2);
  expect(new Set(starts).size).toBe(1);
});

test.describe("DescriptionList dividers", () => {
  test("has cells of 32px, in fewer columns in a narrow container", async ({
    page,
  }) => {
    await page.goto("/description-list-dividers.html");
    const list = page.getByTestId("sm");
    const measure = () =>
      list.evaluate((node) => ({
        height: node.getBoundingClientRect().height,
        columns: getComputedStyle(node).gridTemplateColumns.split(" ").length,
      }));
    expect(await measure()).toEqual({ height: 64, columns: 4 });

    await page.setViewportSize({ width: 320, height: 600 });
    expect(await measure()).toEqual({ height: 128, columns: 2 });
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/description-list-dividers.html");
    await expect(page.getByTestId("md")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
