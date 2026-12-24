import { expect, test } from "./helpers/host";

test.describe("HeaderSearch beside other buttons on a phone", () => {
  for (const { width, dir } of [
    { width: 390, dir: "ltr" },
    { width: 320, dir: "rtl" },
  ]) {
    test(`covers the header at ${width}px in ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/header-narrow.html");
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      const button = page.getByRole("button", { name: "Search", exact: true });
      const search = page.getByRole("search");

      await button.click();
      const header = await page.getByRole("banner").boundingBox();
      expect(await search.boundingBox()).toEqual({
        x: 0,
        y: 0,
        width,
        height: header?.height,
      });
      const menu = await page.getByRole("menu").boundingBox();
      expect([menu?.x, menu?.width]).toEqual([0, width]);

      // The field shows what is typed, above the buttons it covers.
      const input = page.getByRole("textbox");
      await page.keyboard.type("data");
      await expect(input).toHaveValue("data");
      expect((await input.boundingBox())?.width).toBeGreaterThan(200);

      await page.getByRole("button", { name: "Clear search input" }).click();
      await expect(button).toBeFocused();
      expect((await search.boundingBox())?.width).toBe(48);
    });
  }
});
