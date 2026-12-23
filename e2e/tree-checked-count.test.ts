import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("checked counts have no detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/tree-checked-count.html");
  await expect(page.getByText("189 of 192").first()).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});

for (const query of ["", "rtl", "virtual", "virtual&rtl"]) {
  test(`a count goes away before a name is cut (${query || "recursive"})`, async ({
    page,
  }) => {
    for (const width of [304, 264]) {
      await page.goto(`/tree-checked-count.html?width=${width}&${query}`);
      await expect(
        page.locator(".bx--tree-node__count").first(),
      ).toBeAttached();
      const rows = await page.evaluate(() => {
        const tree = document.querySelector(".bx--tree") as HTMLElement;
        const isRtl = getComputedStyle(tree).direction === "rtl";
        const edge = tree.getBoundingClientRect();
        return [...document.querySelectorAll(".bx--tree-node__count")].map(
          (count) => {
            const row = count.closest(".bx--tree-node__label") as HTMLElement;
            const name = row.querySelector(
              ".bx--tree-node__label__text",
            ) as HTMLElement;
            const box = count.getBoundingClientRect();
            const text = (
              count.firstElementChild as HTMLElement
            ).getBoundingClientRect();
            return {
              name: name.textContent?.trim(),
              shown: text.top < box.top + box.height / 2,
              isCut: name.scrollWidth > name.clientWidth,
              end: Math.round(
                isRtl ? box.left - edge.left : edge.right - box.right,
              ),
            };
          },
        );
      });
      expect(rows).toEqual([
        { name: "Frankfurt", shown: true, isCut: false, end: 16 },
        { name: "accounts", shown: true, isCut: false, end: 16 },
        {
          name: "payments-reconciliation",
          shown: width === 304,
          isCut: false,
          end: 16,
        },
      ]);
    }
  });
}
