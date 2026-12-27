import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ColumnProfile", () => {
  test("has no axe violations with a picked bar", async ({ page }) => {
    await page.goto("/column-profile.html?picked");
    await expect(page.locator(".bx--viz-column-profile")).toHaveCount(7);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("moves nothing when the first filter comes", async ({ page }) => {
    await page.goto("/column-profile.html");
    const names = page.locator("thead tr").first();
    const before = await names.boundingBox();
    await page.getByRole("button", { name: /^Missing, 17 of 17/ }).click();
    await expect(page.locator(".bx--table-filters")).toContainText(
      "17 of 120 rows",
    );
    expect(await names.boundingBox()).toEqual(before);
  });

  test("stays under the names of a sticky header and covers the rows", async ({
    page,
  }) => {
    await page.goto("/column-profile.html?sticky");
    const below = page.locator(".bx--table-below");
    await expect(below).toBeVisible();
    const before = await below.boundingBox();
    const covered = await page
      .locator(".bx--data-table_inner-container")
      .evaluate((scroller) => {
        scroller.scrollTop = 200;
        const row = scroller.querySelector(".bx--table-below");
        const box = row?.getBoundingClientRect() ?? new DOMRect();
        // From the last pixel of the names to the last one of the row.
        const edges = [box.top - 0.5, box.top + 0.5, box.bottom - 1];
        return edges.every((y) =>
          document.elementFromPoint(box.left + 20, y)?.closest("thead"),
        );
      });
    expect(covered).toBe(true);
    expect((await below.boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0);
  });

  test("scrolls a focused row out from under the profiles", async ({
    page,
  }) => {
    await page.goto("/column-profile.html?sticky");
    await page
      .locator(".bx--data-table_inner-container")
      .evaluate((scroller) => {
        scroller.scrollTop = 200;
        scroller.querySelectorAll<HTMLInputElement>("tbody input")[3].focus();
      });
    const gap = await page.evaluate(() => {
      const row = document.activeElement?.closest("td");
      const head = document.querySelector("thead");
      return (
        (row?.getBoundingClientRect().top ?? 0) -
        (head?.getBoundingClientRect().bottom ?? 0)
      );
    });
    expect(gap).toBeGreaterThanOrEqual(-1);
  });

  test("keeps the start of a cut fact in a right-to-left page", async ({
    page,
  }) => {
    await page.goto("/column-profile.html");
    await expect(page.locator(".bx--viz-column-profile")).toHaveCount(7);
    const lost = await page.evaluate(() => {
      document.documentElement.dir = "rtl";
      const facts = document.querySelectorAll<HTMLElement>(
        ".bx--viz-column-profile__fact",
      );
      return [...facts].filter((fact) => {
        fact.style.inlineSize = "2.5rem";
        const text = document.createTreeWalker(fact, NodeFilter.SHOW_TEXT);
        while (text.nextNode() && !text.currentNode.textContent?.trim());
        const start = text.currentNode.textContent?.search(/\S/) ?? 0;
        const range = document.createRange();
        range.setStart(text.currentNode, start);
        range.setEnd(text.currentNode, start + 1);
        const box = fact.getBoundingClientRect();
        const first = range.getBoundingClientRect();
        return (
          fact.scrollWidth > fact.clientWidth &&
          (first.left < box.left - 1 || first.right > box.right + 1)
        );
      }).length;
    });
    expect(lost).toBe(0);
  });

  test("leaves no row when the profiles are off", async ({ page }) => {
    await page.goto("/column-profile.html");
    await expect(page.locator(".bx--table-below")).toBeVisible();
    await page.getByRole("button", { name: "Hide column profiles" }).click();
    await expect(page.locator(".bx--table-below")).toBeHidden();
  });
});
