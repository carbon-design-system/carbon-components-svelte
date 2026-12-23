import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("tree branches that load have no detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/tree-branches.html");
  await expect(page.getByText("Load failed")).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});

test("a branch row never cuts its action", async ({ page }) => {
  await page.goto("/tree-branches.html?width=192");
  await expect(page.getByText("Load failed")).toBeAttached();

  const rows = await page.evaluate(() => {
    const tree = document.querySelector(".bx--tree") as HTMLElement;
    const edge = tree.getBoundingClientRect().right - 16;
    return [...document.querySelectorAll(".bx--tree-node__action")].map(
      (action) => {
        const range = document.createRange();
        range.selectNodeContents(action);
        return {
          text: action.textContent,
          past: Math.max(0, range.getBoundingClientRect().right - edge),
        };
      },
    );
  });
  expect(rows).toEqual([
    { text: "Show 4 more", past: 0 },
    { text: "Try again", past: 0 },
  ]);
});

for (const query of ["recursive", "checkbox", "virtual", "virtual&checkbox"]) {
  test(`branch rows start where the names do (${query})`, async ({ page }) => {
    await page.goto(`/tree-branches.html?${query}`);
    await expect(page.getByText("Show 4 more")).toBeVisible();

    const starts = await page.evaluate(() =>
      ["node-001.log", "Show 4 more", "No backups yet"].map((text) => {
        const name = [
          ...document.querySelectorAll(".bx--tree-node__label__text"),
        ].find((element) => element.textContent?.trim() === text);
        return Math.round(name?.getBoundingClientRect().left ?? 0);
      }),
    );
    expect(new Set(starts).size, starts.join()).toBe(1);
  });
}
