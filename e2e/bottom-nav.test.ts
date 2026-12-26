import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const PHONE = { width: 390, height: 844 };

const bar = (page: Page) =>
  page.getByRole("navigation", { name: "Main pages" });
const more = (page: Page) => page.getByRole("button", { name: "More" });

for (const theme of ["white", "g100"]) {
  test(`BottomNav has no detectable accessibility violations (${theme})`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto(`/bottom-nav.html?theme=${theme}`);
    await expect(bar(page)).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
}

test("BottomNav takes the place of the menu button below 672px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 671, height: 800 });
  await page.goto("/bottom-nav.html");
  await expect(bar(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();

  await page.setViewportSize({ width: 672, height: 800 });
  await expect(bar(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});

test("BottomNav leaves the end of the page clear", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/bottom-nav.html");
  await expect(bar(page)).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = await page
    .getByRole("button", { name: "Last button" })
    .boundingBox();
  const list = await bar(page).locator("ul").boundingBox();
  expect(list?.y).toBe(PHONE.height - 56);
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(
    list?.y ?? 0,
  );
});

test("More opens the side nav, and gets focus back when it closes", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/bottom-nav.html");
  const close = page.getByRole("button", { name: "Close menu" });

  await more(page).click();
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more(page)).toBeFocused();
  await expect(close).toBeHidden();

  await page.keyboard.press("Enter");
  await expect(close).toBeFocused();
  await close.click();
  await expect(more(page)).toBeFocused();
});

test("five German names fit at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/bottom-nav.html?lang=de");
  const list = bar(page).locator("ul");
  await expect(list).toBeVisible();
  expect(await list.evaluate((ul) => ul.scrollWidth - ul.clientWidth)).toBe(0);
  const text = await list.getByText("Datenbanken").boundingBox();
  expect(text?.width).toBeGreaterThan(40);
});

for (const width of [320, 360]) {
  test(`long names are cut before "More" leaves the window at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto("/bottom-nav.html?long");
    const button = page.getByRole("button", { name: "Weitere" });
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    const cut = await bar(page)
      .locator(".bx--bottom-nav__text")
      .evaluateAll((names) =>
        names
          .filter((name) => name.scrollWidth > name.clientWidth)
          .map((name) => name.textContent)
          .join(),
      );
    expect(cut).toContain("Schadensmeldungen");
    expect(cut).not.toContain("Fahrzeuge");
    expect(cut).not.toContain("Weitere");
  });
}

test("very large text leaves the icons, which keep their names", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/bottom-nav.html?large");
  await expect(page.getByRole("link", { name: /Access.+2/ })).toBeVisible();
  const text = await bar(page).getByText("Access").boundingBox();
  expect(text?.width).toBeLessThanOrEqual(1);
});

test("the bar scrolls away on a phone that lies on its side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/bottom-nav.html");
  await expect(bar(page)).toBeAttached();
  const list = await bar(page).locator("ul").boundingBox();
  expect(list?.y).toBeGreaterThan(360);
});
