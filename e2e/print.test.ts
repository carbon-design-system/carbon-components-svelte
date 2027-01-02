import { expect, test } from "./helpers/host";

test("prints the content without the controls around it", async ({ page }) => {
  await page.goto("/print.html");
  const table = page.getByTestId("table");
  const height = () =>
    table.evaluate((el) => el.getBoundingClientRect().height);
  expect(await height()).toBeLessThan(600);

  await page.emulateMedia({ media: "print" });

  for (const selector of [
    ".bx--table-toolbar",
    ".bx--pagination",
    ".bx--skeleton__text",
  ]) {
    await expect(page.locator(selector).first()).toBeHidden();
  }
  await expect(page.getByTestId("accordion-content")).toBeVisible();
  // Every row, not the 240px they scroll in on a screen.
  expect(await height()).toBeGreaterThan(1000);

  // A closed tile is as high as its content, and shows what is below the fold.
  for (const id of ["expandable-false", "expandable-true"]) {
    const tile = page.getByTestId(id);
    await expect(tile.getByText(/payments-api-12/)).toBeVisible();
    expect(
      await tile.evaluate((el) => el.scrollHeight - el.clientHeight),
    ).toBeLessThanOrEqual(0);
    expect(
      await tile.evaluate((el) => el.getBoundingClientRect().height),
    ).toBeGreaterThan(176);
  }

  const href = await page
    .getByTestId("external-link")
    .evaluate((el) => getComputedStyle(el, "::after").content);
  expect(href).toBe('" (https://carbon.example.com/docs)"');
  await expect(page.getByTestId("code")).toHaveCSS("white-space", "pre-wrap");
});
