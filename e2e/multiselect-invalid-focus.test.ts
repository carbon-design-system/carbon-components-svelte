import { pixelAt, screenshotPixels } from "plautus";
import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

/** The rendered color of the pixel at (`x`, `y`) inside `locator`'s box. */
async function colorAt(locator: Locator, x: number, y: number) {
  const color = pixelAt(await screenshotPixels(locator), x, y);
  const [r = 0, g = 0, b = 0] = color.match(/\d+/g)?.map(Number) ?? [];
  return { r, g, b };
}

test("an invalid MultiSelect shows the focus outline while focused", async ({
  page,
}) => {
  await page.goto("/multiselect-invalid-focus.html");
  const listBox = page.locator(".bx--multi-select");
  const field = page.getByRole("combobox", { name: /Fruits/ });

  // Invalid and unfocused: the red invalid outline.
  const box = await listBox.boundingBox();
  if (!box) throw new Error("No list box");
  const edgeY = Math.round(box.height / 2);
  const idle = await colorAt(listBox, 1, edgeY);
  expect(idle.r).toBeGreaterThan(idle.b);

  // Focused: the blue focus outline paints over it, as in Dropdown.
  await field.focus();
  await expect(
    page.locator(".bx--list-box__field--wrapper--input-focused"),
  ).toHaveCount(1);
  const focused = await colorAt(listBox, 1, edgeY);
  expect(focused.b).toBeGreaterThan(focused.r);
});
