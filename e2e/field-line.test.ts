import { expect, test } from "./helpers/host";

test("a label is 24px high above every field, whatever the page's line height", async ({
  page,
}) => {
  await page.goto("/field-line.html");
  await expect(page.getByLabel("Town")).toBeVisible();
  const cells = await page.locator(".fields > div").evaluateAll((nodes) =>
    nodes.map((cell) => {
      const field = cell.querySelector(
        ".bx--list-box, .bx--tag-input, .bx--file-field, input:not([type=hidden]), select, textarea",
      );
      return {
        label: cell.querySelector(".bx--label")?.textContent?.trim(),
        height: field
          ? field.getBoundingClientRect().top - cell.getBoundingClientRect().top
          : undefined,
      };
    }),
  );
  expect(cells).toHaveLength(15);
  expect(cells.filter(({ height }) => height !== 24)).toEqual([]);
});

test("a value that doesn't fit ends in an ellipsis in every field", async ({
  page,
}) => {
  await page.goto("/field-line.html");
  await expect(page.getByLabel("Town")).toBeVisible();
  const cut = await page.locator(".fields > div").evaluateAll((nodes) =>
    nodes
      .filter((cell) => {
        // A box of a code holds one character.
        const field = cell.querySelector(
          "input:not([type=file], [type=hidden], .bx--pin-code-input__field)",
        );
        return field && getComputedStyle(field).textOverflow !== "ellipsis";
      })
      .map((cell) => cell.querySelector(".bx--label")?.textContent?.trim()),
  );
  expect(cut).toEqual([]);
});
