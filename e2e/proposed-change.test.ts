import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("proposed change", () => {
  test("rows keep their height when a column is accepted", async ({ page }) => {
    await page.goto("/proposed-change.html?view=table");
    const box = page.getByRole("button", {
      name: "Tampere Proposed, today Tammerfors",
    });
    await expect(box).toHaveAttribute("aria-pressed", "true");
    const height = () =>
      page.locator("table").evaluate((el) => el.offsetHeight);
    const before = await height();
    await parity(page).toHold("axe", { include: "#app" });
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(box).toHaveCount(0);
    expect(Math.abs((await height()) - before)).toBeLessThanOrEqual(1);
  });

  test("a field stays where it is and gives its line to the box", async ({
    page,
  }) => {
    await page.goto("/proposed-change.html");
    const look = (name: string) =>
      page.getByRole("textbox", { name, exact: true }).evaluate((el) => {
        const { top, left, height } = el.getBoundingClientRect();
        const column = el.closest("section")?.getBoundingClientRect().left ?? 0;
        const { borderBottomColor, backgroundColor } = getComputedStyle(el);
        return {
          box: [top, left - column, height],
          line: borderBottomColor,
          background: backgroundColor,
        };
      });
    const proposed = await look("Proposed, cut-off");
    const chosen = await look("Chosen, cut-off");
    const accepted = await look("Accepted, cut-off");
    expect(proposed.box).toEqual(accepted.box);
    expect(proposed.background).toBe(accepted.background);
    expect(accepted.line).not.toBe("rgba(0, 0, 0, 0)");
    expect(proposed.line).toBe("rgba(0, 0, 0, 0)");
    expect(chosen.background).not.toBe(accepted.background);
    await parity(page).toHold("axe", { include: "#app" });
  });
});
