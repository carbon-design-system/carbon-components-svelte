import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("SubHeader", () => {
  test("moves the pages that don't fit to More, and their links still work", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1120, height: 600 });
    await page.goto("/sub-header.html");
    const nav = page.getByRole("navigation", { name: "Order 4500231902" });
    const more = nav.getByRole("button", { name: "More", exact: true });
    await expect(nav.getByRole("link", { name: "Approval" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "History" })).toHaveCount(0);

    await more.click();
    // The links of the "Documents" menu are in the same list.
    await expect(nav.getByRole("link", { name: "Quote" })).toBeVisible();
    await nav.getByRole("link", { name: "History" }).click();

    await expect(page.getByTestId("page")).toHaveText("history");
    // The open page never hides. The ones around it still do.
    await expect(nav.getByRole("link", { name: "History" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Deliveries" })).toHaveCount(0);
    expect(new URL(page.url()).hash).toBe("#history");

    await page.setViewportSize({ width: 1440, height: 600 });
    await expect(more).toHaveCount(0);
    await expect(nav.getByRole("button", { name: "Documents" })).toBeVisible();
  });

  test("keeps the badge and the name of a page in More", async ({ page }) => {
    await page.setViewportSize({ width: 1120, height: 600 });
    await page.goto("/sub-header.html?alerts");
    await page.getByRole("button", { name: "More", exact: true }).click();
    await expect(page.getByRole("link", { name: "Alerts, 3 new" })).toHaveText(
      /Alerts\s*3/,
    );
  });

  test("scrolls the header away on a phone and keeps the row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/sub-header.html?bare&page=history");
    const row = page.getByTestId("order");
    const top = () => row.evaluate((node) => node.getBoundingClientRect().top);
    await expect.poll(top).toBe(48);

    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(top).toBe(0);
    await expect(page.locator(".bx--header")).not.toBeInViewport();
    // The open page scrolls into view, and nothing goes to More.
    await expect(row.getByRole("link", { name: "History" })).toBeInViewport();
    await expect(
      row.getByRole("button", { name: "More", exact: true }),
    ).toHaveCount(0);
  });

  test("scrolls the header away above a sticky banner too", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/sub-header.html?bare&banner");
    const top = () =>
      page
        .getByTestId("banner")
        .evaluate((node) => node.getBoundingClientRect().top);
    await expect.poll(top).toBe(48);

    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(top).toBe(0);
  });

  test("opens its panel over the second row", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await page.goto("/sub-header.html");
    await page.getByRole("button", { name: "4500231902" }).click();
    const panel = page.locator(".bx--sub-header__panel");
    await expect(panel).toBeVisible();
    const covered = await panel.evaluate((node) => {
      const { left, top } = node.getBoundingClientRect();
      return !node.contains(document.elementFromPoint(left + 40, top + 12));
    });
    expect(covered).toBe(false);

    // Nor does the button of a menu show through.
    await page.setViewportSize({ width: 680, height: 600 });
    const hits = await panel.evaluate((node) => {
      const { right } = node.getBoundingClientRect();
      const row = node.closest(".bx--sub-header") as HTMLElement;
      return Array.from(row.querySelectorAll("nav button"), (button) => {
        const box = button.getBoundingClientRect();
        return { x: box.left + 8, y: box.top + box.height / 2, box };
      })
        .filter(({ x, box }) => box.width > 0 && x < right)
        .map(({ x, y }) => node.contains(document.elementFromPoint(x, y)));
    });
    expect(hits).toEqual([true]);
  });

  test("has no accessibility violations with its panel open", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1120, height: 600 });
    await page.goto("/sub-header.html");
    await page.getByRole("button", { name: "4500231902" }).click();
    await expect(
      page.getByRole("option", { name: "4500229417" }),
    ).toBeVisible();

    await parity(page).toHold("axe", { include: ".bx--sub-header" });
  });

  test("keeps the start of a cut Latin title in a right-to-left page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await page.goto("/sub-header.html?bare");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const isStartShown = await page
      .locator(".bx--sub-header__text")
      .evaluate((node) => {
        node.textContent = "Framework order for bolts, washers and studs, 2026";
        const range = document.createRange();
        range.setStart(node.firstChild as Text, 0);
        range.setEnd(node.firstChild as Text, 1);
        const box = node.getBoundingClientRect();
        const first = range.getBoundingClientRect();
        return (
          node.scrollWidth > node.clientWidth && first.left >= box.left - 1
        );
      });
    expect(isStartShown).toBe(true);
  });

  test("sticks two rows below the header", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.goto("/sub-header.html?lower");
    await page.evaluate(() => window.scrollTo(0, 400));
    const tops = () =>
      page
        .locator(".bx--sub-header")
        .evaluateAll((rows) =>
          rows.map((node) => node.getBoundingClientRect().top),
        );
    await expect.poll(tops).toEqual([48, 97]);
  });

  test("has the bar and the text of a dark header", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.goto("/sub-header.html?lower&dark-bar");
    const row = page.getByTestId("order");
    const light = "rgb(244, 244, 244)";
    expect((await row.boundingBox())?.height).toBe(41);
    await expect(page.locator(".bx--sub-header--lower")).toHaveCSS(
      "background-color",
      "rgb(22, 22, 22)",
    );
    for (const name of ["Orders", "Lines"]) {
      await expect(row.getByRole("link", { name })).toHaveCSS("color", light);
    }
    const version = row.getByRole("button", { name: "Version 3" });
    await expect(version).toHaveCSS("color", light);

    // What opens from it lies on a layer.
    const dark = "rgb(22, 22, 22)";
    await version.click();
    await expect(page.getByRole("menuitem", { name: "Version 2" })).toHaveCSS(
      "color",
      dark,
    );
    await page.keyboard.press("Escape");
    const title = row.getByRole("button", { name: "4500231902" });
    await title.click();
    await expect(title).toHaveCSS("color", dark);
  });
});
