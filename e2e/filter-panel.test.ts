import AxeBuilder from "statius/axe";
import { expect, type Page, test } from "./helpers/host";

const rows = (page: Page) =>
  page.locator(
    ".bx--filter-panel__group > :is(.bx--checkbox-wrapper, .bx--radio-button-wrapper)",
  );

for (const theme of ["white", "g100"]) {
  test(`has no axe violations with every type of group, ${theme}`, async ({
    page,
  }) => {
    await page.goto(
      "/filter-panel.html?all&mode=batch&-status=held&type=sepa&due=2026-12-14..",
    );
    await page.evaluate((name) => {
      document.documentElement.setAttribute("theme", name);
      document.documentElement.classList.add(`bx--${name}`);
    }, theme);
    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(violations).toEqual([]);
  });
}

test("fits a whole date and both ends of an amount beside the list", async ({
  page,
}) => {
  await page.goto(
    "/filter-panel.html?all&due=2026-12-14..2026-12-28&amount=10000..50000",
  );
  const fields = page.locator(
    ".bx--filter-panel :is(.bx--date-picker__input, .bx--number input)",
  );
  await expect(fields).toHaveCount(4);
  const cut = await fields.evaluateAll((inputs) =>
    inputs.filter((input) => input.scrollWidth > input.clientWidth),
  );
  expect(cut).toEqual([]);
  await expect(rows(page).first()).toHaveCSS("min-height", "28px");
});

test("fills a phone, with its button at the bottom of the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1400 });
  await page.goto("/filter-panel.html");
  const open = page.getByRole("button", { name: "Filters", exact: true });
  await open.click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await expect(sheet).toHaveCSS("transform", "none");
  await expect(rows(page).first()).toHaveCSS("min-height", "44px");

  const button = sheet.getByRole("button", { name: "Show 600 payments" });
  const [frame, box] = await Promise.all([
    sheet.boundingBox(),
    button.boundingBox(),
  ]);
  expect(frame?.width).toBe(390);
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(1400);

  await sheet.getByText("Rejected").click();
  await sheet.getByRole("button", { name: /^Show \d+ payments$/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId("found")).not.toHaveText("600 payments");
  await expect(page.getByRole("button", { name: "Filters (1)" })).toBeFocused();
});

test("offers the filters to leave out when nothing is found", async ({
  page,
}) => {
  await page.goto(
    "/filter-panel.html?day=2026-12-12&to=Banca+Adriatica&amount=11180..11190",
  );
  const { violations } = await new AxeBuilder({ page })
    .include("#app")
    .analyze();
  expect(violations).toEqual([]);

  const ways = page.locator(".bx--empty-state").getByRole("button");
  await ways.first().click();
  await expect(page.getByTestId("found")).toBeFocused();
  await expect(page.getByTestId("found")).not.toHaveText("0 payments");
  await expect(ways).toHaveCount(0);
});

test("keeps server-rendered filters off a small screen", async ({ page }) => {
  await page.goto("/filter-panel.html");
  const region = page.locator("aside.bx--filter-flyout").first();
  await expect(region).toBeVisible();
  const html = await region.evaluate((node) => node.outerHTML);
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(region).toHaveCount(0);
  await page.evaluate((text) => {
    document.body.insertAdjacentHTML("beforeend", text);
  }, html);
  await expect(region).toBeHidden();
});

test("keeps the height of a search field with tags, and grows by a row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(
    "/filter-panel.html?find&day=2026-12-11&to=Banca+Adriatica&amount=1000..50000",
  );
  const box = page.locator(".bx--search--tags");
  const input = page.getByRole("searchbox", { name: "Find a payment" });
  await expect(box).toHaveCSS("height", "40px");

  await input.click();
  await expect(box).not.toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
  await expect(input).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Shift+Tab");
  await expect(box).toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");

  await page.setViewportSize({ width: 480, height: 800 });
  const [field, text] = await Promise.all([
    box.boundingBox(),
    input.boundingBox(),
  ]);
  expect(field?.height).toBeGreaterThan(64);
  expect(text?.width).toBeGreaterThanOrEqual(128);

  // Too narrow for the longest tag, which is cut off.
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await page.locator(".bar").evaluate((node) => node.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("has no axe violations with tags in the search field", async ({
  page,
}) => {
  await page.goto(
    "/filter-panel.html?find&day=2026-12-11&to=Banca+Adriatica&amount=1000..50000",
  );
  const { violations } = await new AxeBuilder({ page })
    .include(".bar")
    .analyze();
  expect(violations).toEqual([]);
});

test("draws a search field with tags as other fields in high contrast", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(
    "/filter-panel.html?find&day=2026-12-11&to=Banca+Adriatica&amount=1000..50000",
  );
  const box = page.locator(".bx--search--tags");
  await expect(box).toHaveCSS("outline-style", "solid");
  await expect(box).toHaveCSS("outline-width", "2px");
  await page.getByRole("searchbox", { name: "Find a payment" }).focus();
  await expect(box).toHaveCSS("outline-width", "4px");
});
