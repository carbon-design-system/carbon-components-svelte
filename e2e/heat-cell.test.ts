import { contrastRatio } from "plautus";
import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

test("a heat color fills its cell up to the row line, under hover and selection", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  await page.evaluate(() => document.fonts.ready);
  const cell = page
    .getByTestId("blue")
    .locator("tbody tr")
    .nth(1)
    .locator("td");
  const read = () =>
    cell.last().evaluate((td) => {
      const { boxShadow, borderBottomWidth } = getComputedStyle(td);
      return {
        fill:
          boxShadow.startsWith("rgb(69, 137, 255)") &&
          boxShadow.endsWith("inset"),
        line: borderBottomWidth,
        height: td.getBoundingClientRect().height,
        color: getComputedStyle(td.firstElementChild as Element).color,
      };
    });
  const filled = {
    fill: true,
    line: "1px",
    height: 32,
    color: "rgb(22, 22, 22)",
  };
  expect(await read()).toEqual(filled);
  await cell.last().hover();
  expect(await read()).toEqual(filled);
});

test("a heat color fills a total on the heading of a group, below its line", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  const shadows = await page
    .getByTestId("change")
    .locator(".bx--table-row-group td")
    .last()
    .evaluate((td) => getComputedStyle(td).boxShadow.split(/,(?= rgb)/));
  expect(shadows).toHaveLength(2);
  expect(shadows[0]).toContain("0px 1px 0px 0px inset");
  expect(shadows[1]).toMatch(/0px 0px 0px \d{3,}px inset/);
});

test("the heat colors follow the theme and pass axe", async ({ page }) => {
  await page.goto("/heat-cell.html");
  await page.evaluate(() => document.fonts.ready);
  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    await setTheme(page, theme);
    const cells = await page
      .locator(".bx--heat-cell--filled")
      .evaluateAll((els) =>
        els.map((cell) => ({
          text: getComputedStyle(cell).color,
          fill: getComputedStyle(cell.closest("td") as Element).boxShadow.match(
            /rgb\([^)]*\)(?!.*rgb)/,
          )?.[0],
        })),
      );
    const contrast = cells.map(
      ({ text, fill }) => contrastRatio(text, fill ?? "") ?? 0,
    );
    expect.soft(contrast.length, theme).toBe(26);
    expect.soft(Math.min(...contrast), theme).toBeGreaterThanOrEqual(4.5);
    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect.soft(violations, theme).toEqual([]);
  }
});

test("the mark of a note has the color of its number in every state", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  const cell = page.getByTestId("note").locator(".bx--heat-cell");
  const button = page.getByRole("button", { name: "Estimated" });
  const colors = () =>
    cell.evaluate((el) => {
      const svg = el.querySelector(".bx--toggletip-button svg") as Element;
      return {
        number: getComputedStyle(el).color,
        mark: getComputedStyle(svg).fill,
      };
    });
  for (const theme of ["white", "g100"]) {
    await setTheme(page, theme);
    await page.mouse.move(0, 0);
    const { number, mark } = await colors();
    expect.soft(mark, `${theme} at rest`).toBe(number);
    await button.hover();
    expect.soft((await colors()).mark, `${theme} on hover`).toBe(number);
    await button.click();
    await page.mouse.move(0, 0);
    expect.soft((await colors()).mark, `${theme} open`).toBe(number);
    await page.keyboard.press("Escape");
  }
});

test("a focus ring on a heat color has the color of the number", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  const note = page.getByTestId("note");
  const mark = page.getByRole("button", { name: "Estimated" });
  const link = note.getByRole("link", { name: "97%" });
  const inBubble = page.getByRole("link", { name: "Show the runs" });
  const ring = (target: typeof mark) =>
    target.evaluate((el) => getComputedStyle(el).outlineColor);
  // The ring on the dark bubble of a light theme, and the other way around.
  for (const [theme, number, inverse] of [
    ["white", "rgb(22, 22, 22)", "rgb(255, 255, 255)"],
    ["g100", "rgb(255, 255, 255)", "rgb(15, 98, 254)"],
  ] as const) {
    await setTheme(page, theme);
    await link.focus();
    expect.soft(await ring(link), `${theme} link`).toBe(number);
    await mark.focus();
    expect.soft(await ring(mark), `${theme} mark`).toBe(number);
    await mark.press("Enter");
    await inBubble.focus();
    expect.soft(await ring(inBubble), `${theme} bubble`).toBe(inverse);
    await page.keyboard.press("Escape");
  }
});

test("a link on a heat color has the color of the number in every row", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const rows = page.getByTestId("teal").locator("tbody tr");
  for (const theme of ["white", "g100"]) {
    await setTheme(page, theme);
    await page.mouse.move(0, 0);
    for (const [index, state] of ["resting", "selected"].entries()) {
      const cell = rows.nth(index).locator(".bx--heat-cell--filled").last();
      const number = await cell.evaluate((el) => getComputedStyle(el).color);
      const link = cell.getByRole("link");
      await expect.soft(link, `${theme} ${state}`).toHaveCSS("color", number);
      await expect
        .soft(link, `${theme} ${state}`)
        .toHaveCSS("text-decoration-line", "underline");
      await rows.nth(index).locator("td").nth(1).hover();
      await expect
        .soft(link, `${theme} ${state}, hovered`)
        .toHaveCSS("color", number);
    }
  }
});

test("only the links on the heat color itself are underlined", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  const note = page.getByTestId("note");
  await page.getByRole("button", { name: "Estimated" }).click();
  await expect(note.getByText("3 more")).toHaveCSS(
    "text-decoration-line",
    "none",
  );
  await expect(page.getByRole("link", { name: "Show the runs" })).toHaveCSS(
    "text-decoration-line",
    "none",
  );
});

test("a legend names no steps where forced colors remove the fills", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/heat-cell.html");
  const blue = page.getByTestId("blue");
  await expect(blue.getByText("Capacity used, blue")).toBeVisible();
  await expect(blue.getByText("Under 50%")).toBeHidden();
  await expect(
    page.getByTestId("warning").getByText("90% and over"),
  ).toBeVisible();
});
