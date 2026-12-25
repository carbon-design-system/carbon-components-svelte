import { pixels } from "plautus";
import AxeBuilder from "statius/axe";
import { expect, type Page, test } from "./helpers/host";

const field = (page: Page) => page.getByRole("combobox");
const list = (page: Page) => page.getByRole("listbox");

/** Where each chip starts and ends, beside the same letters in the field. */
const drift = (page: Page) =>
  page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>(".bx--search-input");
    if (!input) return [];
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas) return [];
    const style = getComputedStyle(input);
    // `font-kerning` leaves the `font` shorthand empty.
    canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    canvas.fontKerning = "none";
    canvas.letterSpacing = style.letterSpacing;
    canvas.wordSpacing = style.wordSpacing;
    const start =
      input.getBoundingClientRect().left +
      Number.parseFloat(style.paddingLeft) -
      input.scrollLeft;
    let at = 0;
    return [...document.querySelectorAll(".bx--token-search__text > span")].map(
      (run) => {
        const text = run.textContent ?? "";
        const expected =
          start + canvas.measureText(input.value.slice(0, at)).width;
        at += text.length;
        return Math.abs(run.getBoundingClientRect().left - expected);
      },
    );
  });

for (const theme of ["white", "g100"]) {
  test(`has no axe violations with the list open, ${theme}`, async ({
    page,
  }) => {
    await page.goto("/token-search.html?q=regoin:x+status:hedl+to:&panel");
    await page.evaluate((name) => {
      document.documentElement.setAttribute("theme", name);
      document.documentElement.classList.add(`bx--${name}`);
    }, theme);
    await field(page).click();
    await page.keyboard.press("End");
    await page.keyboard.type("ban");
    await page.keyboard.press("ArrowDown");
    await expect(list(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .include("main")
      .include(".bx--token-search__menu")
      .analyze();
    expect(violations).toEqual([]);
  });
}

for (const size of ["xs", "sm", "lg", "xl"]) {
  test(`draws each chip behind its own letters, ${size}`, async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 400 });
    await page.goto(
      `/token-search.html?size=${size}&q=AVAYA+status:held++-to:polder-spaarbank+amount:50..900+Tokyo+due:2026-12-14..2026-12-20`,
    );
    await page.evaluate(() => document.fonts.ready);
    for (const offset of await drift(page)) expect(offset).toBeLessThan(1);

    await field(page).click();
    await page.keyboard.press("End");
    await expect
      .poll(() => field(page).evaluate((input) => input.scrollLeft))
      .toBeGreaterThan(50);
    await expect
      .poll(async () => Math.max(...(await drift(page))))
      .toBeLessThan(1);
  });
}

/** How far the text of the layer is scrolled, beside that of the field. */
const scrolled = (page: Page) =>
  page.evaluate(() => {
    const input = document.querySelector(".bx--search-input");
    const text = document.querySelector(".bx--token-search__text");
    const layer = text?.parentElement;
    if (!input || !layer) return null;
    const { left, width } = text.getBoundingClientRect();
    const box = layer.getBoundingClientRect();
    const padding = Number.parseFloat(getComputedStyle(layer).paddingLeft);
    const space = box.width - 2 * padding;
    const start = left - box.left - padding;
    const isRtl = text.matches(":dir(rtl)");
    return {
      field: Math.round(input.scrollLeft),
      layer: Math.round(isRtl ? space - width - start : -start),
    };
  });

for (const [name, first] of [
  ["Hebrew", "\u05e9\u05dc\u05d5\u05dd"],
  ["Latin", "printer"],
]) {
  test(`keeps a long ${name} text on its chips when the field gets wider`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 400 });
    const text = `${first} status:held amount:50..900 to:polder-spaarbank due:2026-12-14`;
    await page.goto(`/token-search.html?q=${encodeURIComponent(text)}`);
    await field(page).click();
    await page.keyboard.press("End");
    const narrow = await scrolled(page);
    expect(Math.abs(narrow?.field ?? 0)).toBeGreaterThan(50);
    expect(narrow?.layer).toBe(narrow?.field);

    await page.setViewportSize({ width: 440, height: 400 });
    await expect
      .poll(async () => (await scrolled(page))?.field)
      .not.toBe(narrow?.field);
    await expect
      .poll(async () => {
        const wide = await scrolled(page);
        return (wide?.layer ?? 0) - (wide?.field ?? 0);
      })
      .toBe(0);
  });
}

for (const dir of ["ltr", "rtl"]) {
  test(`opens a list as wide as the field, against it, ${dir}`, async ({
    page,
  }) => {
    await page.goto("/token-search.html?panel");
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    await field(page).click();
    await page.keyboard.type("status:");
    const [box, menu] = await Promise.all([
      page.locator(".bx--search").boundingBox(),
      list(page).boundingBox(),
    ]);
    expect(menu?.width).toBe(box?.width);
    expect(menu?.x).toBe(box?.x);
    expect(menu?.y).toBe((box?.y ?? 0) + (box?.height ?? 0));
    await expect(field(page)).toHaveCSS("outline-style", "solid");
  });
}

test("undoes a suggestion as one edit", async ({ page }) => {
  await page.goto("/token-search.html");
  await field(page).click();
  await page.keyboard.type("status:he");
  await page.keyboard.press("Tab");
  await expect(field(page)).toHaveValue("status:held ");
  await page.evaluate(() => document.execCommand("undo"));
  await expect(field(page)).toHaveValue("status:he");
});

test("follows the panel, and the panel follows it", async ({ page }) => {
  await page.goto("/token-search.html?panel&q=E2E");
  await page.locator(".panel").getByText("Rejected").click();
  await expect(field(page)).toHaveValue("status:rejected E2E");
  await field(page).fill("status:held");
  await expect(page.getByRole("checkbox", { name: /^Held/ })).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: /^Rejected/ }),
  ).not.toBeChecked();
});

test("closes the outline of each chip in high contrast", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/token-search.html?q=status:held+to:banca-adriatica");
  const chips = page.locator(".bx--token-search__filter");
  await expect(chips).toHaveCount(2);
  for (const box of [
    await chips.first().boundingBox(),
    await chips.last().boundingBox(),
  ]) {
    if (!box) throw new Error("no chip");
    // The strip where the end side of the outline is, beside the letters.
    const clip = {
      x: Math.round(box.x + box.width) + 1,
      y: Math.round(box.y + box.height / 2) - 2,
      width: 4,
      height: 4,
    };
    const image = await pixels(await page.screenshot({ clip }));
    expect(image.count([]).commonest?.share).toBeLessThan(1);
  }
});
