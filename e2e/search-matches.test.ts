import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("the buttons are as high as the field, and the count is 8px from it", async ({
  page,
}) => {
  await page.goto("/search-matches.html");
  const rows = await page.locator("[data-alone]").evaluateAll((rows) =>
    rows.map((row) => {
      const field = row.querySelector("input")?.getBoundingClientRect();
      const words = row.querySelector("[role=status] > *");
      const button = row.querySelector(".bx--search-matches button");
      return {
        higher:
          (button?.getBoundingClientRect().height ?? 0) - (field?.height ?? 0),
        gap: (words?.getBoundingClientRect().left ?? 0) - (field?.right ?? 0),
      };
    }),
  );
  expect(rows).toEqual(rows.map(() => ({ higher: 0, gap: 8 })));
});

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/search-matches.html");
  await parity(page).toHold("axe", { include: ["#app"] });
});
