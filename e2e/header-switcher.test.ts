import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

// The trigger sits outside HeaderUtilities, where header actions get the
// header's text color. Without its own rule it kept the browser's button
// color: black in a light page, so black on the classic header's dark bar.
function colors(page: import("statius/test").Page) {
  return page.evaluate(() => {
    const trigger = document.querySelector(".bx--header-switcher__trigger");
    const header = trigger?.closest(".bx--header");
    if (!trigger || !header) throw new Error("no HeaderSwitcher in a Header");
    return {
      trigger: getComputedStyle(trigger).color,
      header: getComputedStyle(header).color,
    };
  });
}

test("the classic header's switcher text takes the header's color", async ({
  page,
}) => {
  await page.goto("/uishell-classic.html");
  const { trigger, header } = await colors(page);
  expect(trigger).toBe(header);
});

for (const theme of ["white", "g100"]) {
  test(`the switcher text takes the header's color in ${theme}`, async ({
    page,
  }) => {
    await page.goto("/header-switcher.html");
    await setTheme(page, theme);
    const { trigger, header } = await colors(page);
    expect(trigger).toBe(header);
  });
}

// The menu hangs from the trigger's start edge and stays on screen: a
// physical `left: 0` opened it on the wrong edge in a right-to-left page and
// ran it off the far edge on a narrow screen.
function edges(page: import("statius/test").Page) {
  return page.evaluate(() => {
    const trigger = document
      .querySelector(".bx--header-switcher__trigger")
      ?.getBoundingClientRect();
    const menu = document
      .querySelector(".bx--header-switcher__menu")
      ?.getBoundingClientRect();
    if (!trigger || !menu) throw new Error("no open HeaderSwitcher");
    return {
      trigger: { left: trigger.left, right: trigger.right },
      menu: { left: menu.left, right: menu.right },
      width: document.documentElement.clientWidth,
    };
  });
}

test("the menu opens from the trigger's end edge in a right-to-left page", async ({
  page,
}) => {
  await page.goto("/header-switcher.html");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const { trigger, menu } = await edges(page);
  expect(menu.right).toBeCloseTo(trigger.right, 0);
});

test("the menu stays on a 320px screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto("/header-switcher.html");
  const { menu, width } = await edges(page);
  expect(menu.left).toBeGreaterThanOrEqual(0);
  expect(menu.right).toBeLessThanOrEqual(width);
});

test("a menu without items lines up with the trigger's end without room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto("/header-switcher-items.html?end=slot");
  await page.click(".bx--header-switcher__trigger");
  const { trigger, menu } = await edges(page);
  expect(menu.right).toBeCloseTo(trigger.right, 0);
});

function headerAndMenu(page: import("statius/test").Page) {
  return page.evaluate(() => {
    const menu = document.querySelector(".bx--header-switcher__menu");
    const header = menu?.closest(".bx--header")?.getBoundingClientRect();
    if (!menu || !header) throw new Error("no open HeaderSwitcher");
    const { left, right, top } = menu.getBoundingClientRect();
    return {
      header: { left: header.left, right: header.right, top: header.bottom },
      menu: { left, right, top },
    };
  });
}

test("the menu hangs from a header below a banner on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/shell-banner.html?switcher");
  await page.click(".bx--header-switcher__trigger");
  const { header, menu } = await headerAndMenu(page);
  expect(header.top).toBeGreaterThan(48);
  expect(menu).toEqual(header);
});

test("the menu shows above a rail on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/shell-banner.html?switcher");
  await page.click(".bx--header-switcher__trigger");
  const { menu } = await headerAndMenu(page);
  const onTop = await page.evaluate(
    ({ left, top }) =>
      document
        .elementFromPoint(left + 10, top + 10)
        ?.closest(".bx--header-switcher__menu, .bx--side-nav")?.className,
    menu,
  );
  expect(onTop).toContain("header-switcher__menu");
});

test.describe("in a boxed shell", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
  });

  test("the menu fills a narrow header", async ({ page }) => {
    await page.goto("/uishell-container.html?switcher=narrow");
    await page.click(".bx--header-switcher__trigger");
    const { header, menu } = await headerAndMenu(page);
    expect(menu).toEqual(header);
  });

  test("the menu stays inside a wide header", async ({ page }) => {
    await page.goto("/uishell-container.html?switcher=wide");
    await page.click(".bx--header-switcher__trigger");
    const { header, menu } = await headerAndMenu(page);
    expect(menu.right).toBeLessThanOrEqual(header.right);
  });
});
