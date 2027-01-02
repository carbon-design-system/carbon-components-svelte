import type { Locator, Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const TOTAL = 12_000;
const COUNTS = /^Import ([\d,]+)(?:, leave out (\d+))?$/;

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const back = (page: Page) =>
  page.getByRole("button", { name: "Back", exact: true });
const proceed = (page: Page) => button(page, "Continue");
const importButton = (page: Page) => button(page, COUNTS);
const input = (page: Page) => page.locator('input[type="file"]');

async function offline(page: Page, value: boolean) {
  await page.evaluate((isOffline) => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => !isOffline,
    });
  }, value);
}

async function choose(page: Page, lines: string[], name = "suppliers.csv") {
  await input(page).setInputFiles({
    name,
    mimeType: "text/csv",
    buffer: Buffer.from(lines.join("\n")),
  });
}

async function openColumns(page: Page) {
  await button(page, "Use the example file").click();
  await proceed(page).click();
  await expect(page.getByLabel("Column for Country")).toBeVisible();
}

async function openCheck(page: Page) {
  await openColumns(page);
  await button(page, "Check 12,000 rows").click();
  await expect(importButton(page)).toBeVisible();
}

/** The counts on the button, which add up to all rows of the file. */
async function expectCounts(page: Page, left: number) {
  await expect(importButton(page)).toHaveAccessibleName(
    `Import ${(TOTAL - left).toLocaleString("en-US")}${left ? `, leave out ${left}` : ""}`,
  );
}

test.describe("Import a CSV file recipe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/import-csv.html");
    await offline(page, false);
  });

  test("no file, a wrong type, a file that is too big, and no rows", async ({
    page,
  }) => {
    const error = page.getByRole("alert");
    await proceed(page).click();
    await expect(error).toHaveText("Choose a CSV file");

    await choose(page, ["x"], "suppliers.xlsx");
    await expect(error).toContainText("suppliers.xlsx can't be added");

    // Made in the page, since 26 MB took CI up to 30 s to send there.
    await input(page).evaluate((element) => {
      const files = new DataTransfer();
      files.items.add(
        new File([new Uint8Array(26 * 1024 * 1024)], "big.csv", {
          type: "text/csv",
        }),
      );
      (element as HTMLInputElement).files = files.files;
      element.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await expect(error).toContainText("The limit is 25 MB");

    await choose(page, ["No.;Company"]);
    await proceed(page).click();
    await expect(error).toHaveText("This file has no rows");
  });

  test("a column that isn't found has to be chosen", async ({ page }) => {
    await choose(page, [
      "Number,Name,Mail,Land",
      'S-1,"Harrow, Finch ""&"" Sons",a@b.example,GB',
    ]);
    await proceed(page).click();
    const country = page.getByLabel("Column for Country");
    await expect(country).toHaveValue("");
    await expect(page.getByText('Harrow, Finch "&" Sons')).toBeVisible();

    await button(page, "Check 1 row").click();
    await expect(country).toBeFocused();
    await expect(country).toHaveAttribute("aria-invalid", "true");

    await country.selectOption("3");
    await button(page, "Check 1 row").click();
    await expect(page.getByText("Ready to import")).toBeVisible();
    await expect(button(page, "Import 1")).toBeEnabled();
  });

  test("refuses a column that most of the values don't fit in", async ({
    page,
  }) => {
    await openColumns(page);
    const country = page.getByLabel("Column for Country");
    await country.selectOption("5");
    await button(page, "Check 12,000 rows").click();
    await expect(
      page.getByText("12,000 of 12,000 values don't fit"),
    ).toBeVisible();
    await expect(country).toBeFocused();

    await country.selectOption("3");
    await expect(country).not.toHaveAttribute("aria-invalid", "true");
    await button(page, "Check 12,000 rows").click();
    await expectCounts(page, 12);
  });

  test("pages through many wrong values, and counts all of them", async ({
    page,
  }) => {
    await choose(page, [
      "Number,Name,Email,Country",
      ...Array.from({ length: 200 }, (_, i) =>
        [
          `S-${i}`,
          `Supplier ${i}`,
          i < 60 ? "none" : `a${i}@b.example`,
          i < 120 ? "Germany" : "DE",
        ].join(","),
      ),
    ]);
    await proceed(page).click();
    await button(page, "Check 200 rows").click();
    await expect(page.getByText("180 values need you")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(50);

    await button(page, "Change 120 from Germany to DE").click();
    await expect(button(page, "Import 140, leave out 60")).toBeVisible();
    await button(page, "Next page").click();
    await expect(page.locator("tbody tr")).toHaveCount(50);
    await button(page, "Leave out line 30").first().click();
    await expect(button(page, "Import 140, leave out 60")).toBeVisible();
  });

  test("a number can't be given twice", async ({ page }) => {
    await choose(page, [
      "Number,Name,Email,Country",
      "S-1,Calder,a@b.example,GB",
      "S-1,Merlow,a@b.example,Germany",
      "S-1,Nordlys,a@b.example,NO",
    ]);
    await proceed(page).click();
    await button(page, "Check 3 rows").click();
    await expect(page.getByText("Also in line 2", { exact: true })).toHaveCount(
      2,
    );

    await page.getByLabel("Number, line 3").fill("S-77");
    await page.getByLabel("Number, line 4").fill("S-77");
    await expect(
      page.getByText("Also in line 3", { exact: true }),
    ).toBeVisible();
    await expect(button(page, "Import 1, leave out 2")).toBeVisible();

    // The first of them goes.
    await button(page, "Leave out line 3").first().click();
    await expect(button(page, "Import 2, leave out 1")).toBeVisible();
  });

  test("corrects values, and the counts add up", async ({ page }) => {
    await openCheck(page);
    // The color of an error is too light on the row under the pointer.
    await page.mouse.move(0, 0);
    await parity(page).toHold("axe", { include: "#app" });
    await expectCounts(page, 12);
    await expect(page.getByText("In use by Merlow Textiles BV")).toBeVisible();

    const rows = page.locator("tbody tr");
    const top = async () =>
      (await rows.nth(11).boundingBox())?.y.toFixed(1) ?? "";
    const before = await top();

    // One press for all rows, and back.
    const german = button(page, /from Deutschland to DE|back to Deutschland/);
    await expect(german).toHaveText("Change 4 from Deutschland to DE");
    await german.click();
    await expectCounts(page, 8);
    await expect(german).toBeFocused();
    await german.click();
    await expectCounts(page, 12);
    await german.click();
    await button(page, "Change 2 from Germany to DE").click();
    await expectCounts(page, 6);

    await button(page, "Use 30").click();
    await expect(button(page, "Undo")).toBeFocused();
    await page.getByLabel("Number, line 7735").fill("S-04119");
    await expectCounts(page, 4);

    // A number that another row of the file has.
    await page.getByLabel("Number, line 7735").fill("S-10001");
    await expect(
      page.getByText("Also in line 2", { exact: true }),
    ).toBeVisible();
    await expectCounts(page, 5);
    await page.getByLabel("Number, line 7735").fill("S-04119");

    await button(page, "Leave out line 704").click();
    await expectCounts(page, 4);
    await button(page, "Take in line 704").click();
    await page.getByLabel("Email, line 704").fill("info@nordlys.example");
    await expectCounts(page, 3);

    await expect(rows).toHaveCount(12);
    expect(await top()).toBe(before);
  });

  test("keeps the corrections until their column changes", async ({ page }) => {
    await openCheck(page);
    await button(page, "Change 4 from Deutschland to DE").click();
    await button(page, "Use 30").click();
    await expectCounts(page, 7);

    await back(page).click();
    await back(page).click();
    await proceed(page).click();
    await button(page, "Check 12,000 rows").click();
    await expectCounts(page, 7);

    await back(page).click();
    await page.getByLabel("Column for Pays after, in days").selectOption("");
    await button(page, "Check 12,000 rows").click();
    await expectCounts(page, 6);
    await back(page).click();
    await page.getByLabel("Column for Pays after, in days").selectOption("4");
    await button(page, "Check 12,000 rows").click();
    await expectCounts(page, 8);
  });

  test("a failed request keeps the corrections", async ({ page }) => {
    await openColumns(page);
    await offline(page, true);
    await button(page, "Check 12,000 rows").click();
    await expect(page.getByText("The rows weren't checked")).toBeVisible();
    await offline(page, false);
    await button(page, "Check 12,000 rows").click();
    await button(page, "Use 30").click();

    await offline(page, true);
    await importButton(page).click();
    await expect(page.getByText("Nothing was imported")).toBeVisible();
    await expect(importButton(page)).toBeFocused();
    await expectCounts(page, 11);
  });

  test("sends once without a jump, and offers the rows left out", async ({
    page,
  }) => {
    await openCheck(page);
    // From the top of the page, which a press may scroll.
    const placeOf = (locator: Locator) =>
      locator.evaluate((element) => {
        const { x, y, width } = element.getBoundingClientRect();
        return [x, y + window.scrollY, width].map(Math.round);
      });
    const before = await placeOf(importButton(page));
    await importButton(page).dblclick();
    await expect(page.getByText(/^[\d,]+ of 11,988 sent$/)).toBeVisible();
    const sending = button(page, "Importing");
    await expect(sending).toHaveAttribute("aria-disabled", "true");
    expect(await placeOf(sending)).toEqual(before);

    await expect(
      page.getByRole("heading", {
        name: "11,988 suppliers imported, 12 left out",
      }),
    ).toBeVisible();

    await page.evaluate(() => {
      URL.createObjectURL = (blob) => {
        (blob as Blob).text().then((text) => {
          document.body.dataset.csv = text;
        });
        return "#";
      };
    });
    await button(page, "Download 12 rows").click();
    await expect(page.locator("body")).toHaveAttribute(
      "data-csv",
      /7735,In use by Merlow Textiles BV,S-04118,/,
    );

    await button(page, "Import another file").click();
    await expect(button(page, "Use the example file")).toBeVisible();
  });
});
