import { expect, test } from "./helpers/host";

test("the print view takes the place of the table on paper only", async ({
  page,
}) => {
  await page.goto("/data-table-print.html");
  const view = page.locator(".bx--data-table-print");
  const screen = page.locator(".bx--data-table-container");
  const pagination = page.locator(".bx--pagination");
  await expect(screen).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(view).toBeHidden();
  await expect(screen).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(view).toBeVisible();
  await expect(screen).toBeHidden();
  await expect(pagination).toBeHidden();
  await expect(view.locator("table")).toHaveCount(2);
  await expect(view.locator("tbody tr")).toHaveCount(401);

  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(view).toHaveCount(0);
  await expect(screen).toBeVisible();
});

test("the print view stays black on white in a dark theme", async ({
  page,
}) => {
  await page.goto("/data-table-print.html");
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    document.documentElement.setAttribute("theme", "g100");
    window.dispatchEvent(new Event("beforeprint"));
  });
  const view = page.locator(".bx--data-table-print");
  await expect(view).toHaveCSS("color", "rgb(22, 22, 22)");
  await expect(view).toHaveCSS("background-color", "rgb(255, 255, 255)");
});
