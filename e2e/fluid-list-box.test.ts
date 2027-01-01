import { expect, test } from "./helpers/host";

test("a fluid filterable MultiSelect shows its options above the field", async ({
  page,
}) => {
  await page.goto("/fluid-list-box.html");
  const select = page.getByTestId("fluid-list-box-up");
  const field = select.getByPlaceholder("Filter channels");
  await field.click();

  const menu = await select.getByRole("listbox").boundingBox();
  const input = await field.boundingBox();
  expect(menu?.height).toBeGreaterThan(100);
  expect((menu?.y ?? 0) + (menu?.height ?? 0)).toBeLessThanOrEqual(
    input?.y ?? 0,
  );
});

// The status icon sits beside the message, not in the field.
test("a fluid Dropdown gives its value the same room with a status", async ({
  page,
}) => {
  await page.goto("/fluid-list-box.html");
  const room = (state: string) =>
    page
      .getByTestId(`fluid-list-box-${state}`)
      .locator(".bx--list-box__field")
      .evaluate((field) => getComputedStyle(field).paddingInlineEnd);
  const neutral = await room("neutral");
  expect(await room("invalid")).toBe(neutral);
  expect(await room("warning")).toBe(neutral);
});
