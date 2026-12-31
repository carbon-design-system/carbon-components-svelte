import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

async function boxOf(page: Page, id: string) {
  const box = await page.locator(`#payee-address-${id}`).boundingBox();
  if (!box) throw new Error(`no box for ${id}`);
  return box;
}

test.describe("AddressForm", () => {
  test("puts the fields of one line of the address side by side", async ({
    page,
  }) => {
    await page.goto("/address-form.html?country=GB");
    const [street, city, code] = await Promise.all(
      ["lines", "locality", "postalCode"].map((id) => boxOf(page, id)),
    );
    expect(Math.abs(city.y - code.y)).toBeLessThanOrEqual(0.5);
    expect(city.width).toBeGreaterThan(code.width * 1.9);
    expect(
      Math.abs(code.x + code.width - street.x - street.width),
    ).toBeLessThanOrEqual(0.5);
  });

  for (const country of ["US", "MX", "BR"]) {
    for (const width of [440, 640]) {
      test(`shows the regions of ${country} in full at ${width}px`, async ({
        page,
      }) => {
        await page.goto(`/address-form.html?country=${country}&width=${width}`);
        const cut = await page
          .locator("#payee-address-region")
          .evaluate((select: HTMLSelectElement) => {
            const style = getComputedStyle(select);
            const pen = document.createElement("canvas").getContext("2d")!;
            pen.font = style.font;
            pen.letterSpacing = style.letterSpacing;
            const room =
              select.clientWidth -
              Number.parseFloat(style.paddingInlineStart) -
              Number.parseFloat(style.paddingInlineEnd);
            return [...select.options]
              .map((option) => option.text)
              .filter((text) => pen.measureText(text).width > room);
          });
        expect(cut).toEqual([]);
      });
    }
  }

  test("has one column where it is narrow", async ({ page }) => {
    await page.goto("/address-form.html?country=US&narrow");
    const boxes = await Promise.all(
      ["country", "lines", "locality", "region", "postalCode"].map((id) =>
        boxOf(page, id),
      ),
    );
    for (const { x, width } of boxes)
      expect([x, width]).toEqual([boxes[0].x, boxes[0].width]);
  });

  test("keeps the fields in place when errors show", async ({ page }) => {
    await page.goto("/address-form.html?country=US&empty");
    const offset = async () =>
      (await boxOf(page, "postalCode")).y - (await boxOf(page, "country")).y;
    const before = await offset();
    await page.getByRole("button", { name: "Add recipient" }).click();
    const summary = page.getByRole("group", { name: "Fix 4 errors" });
    await expect(summary).toBeFocused();
    expect(Math.abs((await offset()) - before)).toBeLessThanOrEqual(0.5);
    await parity(page).toHold("axe", { include: "#app" });

    await summary.getByRole("link", { name: "Enter the state." }).click();
    await expect(page.getByLabel("State")).toBeFocused();
  });

  test("changes the country with the keyboard, there and back", async ({
    page,
  }) => {
    await page.goto("/address-form.html?country=US");
    const country = page.getByLabel("Country");
    await country.selectOption("GB");
    await expect(page.getByLabel("Postcode")).toHaveValue("");
    await expect(page.getByLabel("State")).toHaveCount(0);
    await country.selectOption("US");
    await expect(page.getByLabel("State")).toHaveValue("VA");
    await expect(page.getByLabel("ZIP code")).toHaveValue("23517");
    await expect(page.getByTestId("written")).toContainText(
      "Norfolk, VA 23517",
    );
  });
});
