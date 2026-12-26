import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/fluid-status.html");
});

for (const state of ["invalid", "warn"]) {
  test(`fluid fields in one row are as tall as each other (${state})`, async ({
    page,
  }) => {
    const fields = await page
      .getByTestId(state)
      .locator("> div")
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const { top, height } = cell.getBoundingClientRect();
          const message = cell.querySelector(".bx--form-requirement");
          return {
            label: cell.querySelector(".bx--label")?.textContent?.trim(),
            height: Math.round(height),
            message: Math.round(
              (message?.getBoundingClientRect().top ?? 0) - top,
            ),
          };
        }),
      );
    expect(fields).toHaveLength(8);
    const { height, message } = fields[0];
    expect(fields).toEqual(
      fields.map(({ label }) => ({ label, height, message })),
    );
  });
}

test("the values of invalid fluid fields in one row share a baseline", async ({
  page,
}) => {
  const inputs = page
    .getByTestId("invalid")
    .locator("> div:nth-child(-n+4) input");
  await expect(inputs).toHaveCount(4);
  await parity(inputs).toHold("aligned", { edge: "baseline", tolerance: 0.25 });
});
