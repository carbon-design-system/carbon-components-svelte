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

// A browser leaves out backgrounds, so a small mark that is only one is gone
// unless its `print-color-adjust` is `exact`. Text inherits that, and then
// isn't darkened, so pale text needs a ground that prints too.
test("prints the marks that are only a background", async ({ page }) => {
  await page.goto("/print-marks.html");
  await expect(page.getByText("Pump P-207")).toBeVisible();
  await page.emulateMedia({ media: "print" });

  const { exact, lost, bare } = await page.evaluate(() => {
    const PARTS = ["", "::before", "::after"];
    const CLEAR = ["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"];
    const size = (el: Element, pseudo: string) => {
      const box = pseudo
        ? getComputedStyle(el, pseudo)
        : el.getBoundingClientRect();
      return [box.width, box.height].map((side) =>
        Number.parseFloat(String(side)),
      );
    };
    const draws = (el: Element, pseudo: string) => {
      const style = getComputedStyle(el, pseudo);
      return (
        size(el, pseudo).every((side) => side > 0) &&
        (style.backgroundImage !== "none" ||
          !CLEAR.includes(style.backgroundColor))
      );
    };
    const isExact = (el: Element, pseudo = "") =>
      getComputedStyle(el, pseudo).printColorAdjust === "exact";
    const hasGround = (el: Element) =>
      PARTS.some((pseudo) => {
        const [width, height] = size(el, pseudo);
        const [fullWidth, fullHeight] = size(el, "");
        return (
          draws(el, pseudo) &&
          width > fullWidth * 0.9 &&
          height > fullHeight * 0.9
        );
      });

    const marks = { exact: 0, lost: [] as string[], bare: [] as string[] };
    for (const el of document.querySelectorAll("main *")) {
      for (const pseudo of PARTS) {
        if (!draws(el, pseudo)) continue;
        // A surface: a row, a field, or a tile.
        if (!pseudo && size(el, "")[1] > 24) continue;
        if (isExact(el, pseudo)) marks.exact += 1;
        else marks.lost.push(`${el.getAttribute("class")}${pseudo}`);
      }

      const text = [...el.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim())
        .join("");
      if (!text || el.closest("svg, [class*=visually-hidden]")) continue;
      let part: Element | null = el;
      while (part && isExact(part) && !hasGround(part))
        part = part.parentElement;
      if (isExact(el) && !(part && isExact(part))) marks.bare.push(text);
    }
    return marks;
  });
  expect(lost).toEqual([]);
  expect(bare).toEqual([]);
  expect(exact).toBeGreaterThan(50);

  for (const text of ["Overdue", "Pump P-207", "Week", "14"]) {
    await expect(page.getByText(text, { exact: true })).toHaveCSS(
      "print-color-adjust",
      "exact",
    );
  }
});
