import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

for (const query of ["", "select&collapsed", "paged"]) {
  test(`row groups have no detectable accessibility violations (${query || "basic"})`, async ({
    page,
  }) => {
    await page.goto(`/data-table-row-groups.html?${query}`);
    await expect(page.getByText("EMEA")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
}

for (const query of [
  "",
  "select",
  "expand",
  "paged",
  "select&expand",
  "rtl&select",
]) {
  test(`a group's name starts where its cells do (${query || "basic"})`, async ({
    page,
  }) => {
    for (const size of ["compact", "tall"]) {
      await page.goto(`/data-table-row-groups.html?size=${size}&${query}`);
      const { starts, heights } = await page.evaluate(() => {
        const table = document.querySelector("table") as HTMLElement;
        const isRtl = getComputedStyle(table).direction === "rtl";
        const start = (element: Element | null | undefined) => {
          const range = document.createRange();
          range.selectNodeContents(element as Element);
          const box = range.getBoundingClientRect();
          return Math.round(isRtl ? box.right : box.left);
        };
        const rows = [...document.querySelectorAll("tr[data-row]")];
        const headings = [...document.querySelectorAll(".bx--table-row-group")];
        const row = rows[0].querySelectorAll("[headers$='-name']")[0];
        return {
          starts: [
            start(
              document.querySelector("th[id$='-name'] .bx--table-sort")
                ?.firstElementChild,
            ),
            start(row),
            start(headings[0].querySelector(".bx--table-row-group__label")),
          ],
          heights: [rows[0], headings[0]].map((element) =>
            Math.round(element.getBoundingClientRect().height),
          ),
        };
      });
      expect(new Set(starts).size, `${size}: ${starts.join()}`).toBe(1);
      expect(heights[1], size).toBe(heights[0]);
    }
  });
}
