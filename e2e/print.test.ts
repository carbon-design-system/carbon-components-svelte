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

  // Every line of code, wrapped, with nothing that only works on a screen.
  for (const id of ["snippet-multi", "snippet-lines", "snippet-single"]) {
    const snippet = page.getByTestId(id);
    await expect(snippet.locator(".bx--copy-btn")).toBeHidden();
    const container = snippet.locator(".bx--snippet-container");
    await expect(container).toHaveCSS("mask-image", "none");
    expect(
      await container.evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]),
    ).toEqual([0, 0]);
  }
  await expect(page.locator(".bx--snippet-btn--expand")).toHaveCount(2);
  for (const button of await page.locator(".bx--snippet-btn--expand").all()) {
    await expect(button).toBeHidden();
  }

  const href = await page
    .getByTestId("external-link")
    .evaluate((el) => getComputedStyle(el, "::after").content);
  expect(href).toBe('" (https://carbon.example.com/docs)"');
  await expect(page.getByTestId("code")).toHaveCSS("white-space", "pre-wrap");
});
