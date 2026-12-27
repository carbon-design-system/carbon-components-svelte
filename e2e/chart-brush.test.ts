import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/chart-brush.html");
  await expect(page.getByRole("slider", { name: "First week" })).toBeVisible();
});

test("a brushable chart has no accessibility violations", async ({ page }) => {
  await parity(page).toHold("axe", { include: "#app" });
});

test("picks whole bars with a drag, a press and the handles", async ({
  page,
}) => {
  const range = page.getByTestId("range");
  const plot = await page
    .getByTestId("orders")
    .locator(".bx--viz-brush__hit")
    .boundingBox();
  if (!plot) throw new Error("missing plot");
  const y = plot.y + 20;
  /** The middle of a week. */
  const x = (week: number) => plot.x + ((week + 0.5) / 26) * plot.width;
  const drag = async (from: number, to: number, at = y) => {
    await page.mouse.move(from, at);
    await page.mouse.down();
    await page.mouse.move((from + to) / 2, at);
    await page.mouse.move(to, at);
    await page.mouse.up();
  };

  await drag(x(8), x(13));
  await expect(range).toHaveText("8 13");
  await expect(page.getByTestId("events")).toHaveText("1");
  await expect(page.getByText(/^1–5 of 42 items/)).toBeVisible();

  // The handle stands at the end of week 13.
  const edge = plot.x + (14 / 26) * plot.width;
  await drag(edge + 6, edge + 6 + (2 / 26) * plot.width);
  await expect(range).toHaveText("8 15");

  await page.mouse.click(x(3), y);
  await expect(range).toHaveText("3 3");
  await page.mouse.click(x(3), y);
  await expect(range).toHaveText("none");
});
