import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz activity lanes", () => {
  test("have no accessibility violations", async ({ page }) => {
    await page.goto("/viz-activity-lanes.html");
    await page.getByRole("button", { name: "to Nils" }).first().click();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("walks a lane, and to the nearest event of another", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 500 });
    await page.goto("/viz-activity-lanes.html");
    const bar = (name: string) => page.getByRole("button", { name });

    await bar("18:43, Ines Albrecht").focus();
    await page.keyboard.press("ArrowRight");
    await expect(bar("18:45, Ines Albrecht")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(bar("18:45, Farid Rahimi")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowDown");
    await expect(bar("18:44, Agent")).toBeFocused();
  });

  for (const dir of ["ltr", "rtl"]) {
    test(`puts the names of markers beside their lines, ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 500 });
      await page.goto("/viz-activity-lanes.html?view=markers&markers=close");
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      const places = () =>
        page.evaluate(() => {
          const boxes = (selector: string) =>
            [...document.querySelectorAll<HTMLElement>(selector)].map((el) => ({
              left: el.getBoundingClientRect().left,
              right: el.getBoundingClientRect().right,
              isCut: el.scrollWidth > el.clientWidth,
            }));
          const lines = boxes(".bx--viz-lanes__marker");
          return boxes(".bx--viz-lanes__marker-label").map((label, i) => {
            const { left, right } = lines[i] ?? { left: 0, right: 0 };
            const gap = Math.max(label.left - right, left - label.right);
            return !label.isCut && gap > 3 && gap < 9;
          });
        });
      await expect.poll(places).toEqual([true, true, true, true, true]);
    });
  }

  for (const dir of ["ltr", "rtl"]) {
    test(`keeps the time of the selected event inside the axis, off the ticks, ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 500 });
      await page.goto("/viz-activity-lanes.html");
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      const faults = () =>
        page.evaluate(() => {
          const boxes = (selector: string) =>
            [...document.querySelectorAll(selector)].map((el) =>
              el.getBoundingClientRect(),
            );
          const [label] = boxes(".bx--viz-lanes__moment");
          const [axis] = boxes(".bx--viz-lanes__axis");
          const [line] = boxes(".bx--viz-lanes__moment-line");
          if (!(label && axis && line)) return "no label";
          if (label.left < axis.left - 1 || label.right > axis.right + 1) {
            return "outside";
          }
          if (line.left < label.left || line.right > label.right) return "line";
          if (Math.abs(line.top - label.bottom) > 1) return "gap";
          return boxes(".bx--viz-lanes__tick").some(
            (tick) => tick.left < label.right && tick.right > label.left,
          )
            ? "tick"
            : "none";
        });
      for (const name of ["5 places", "to Piotr", "Wed 14:00", "Tue 06:00"]) {
        await page.getByRole("button", { name }).click();
        await expect.poll(faults).toBe("none");
      }
    });
  }

  test("puts bars below each other where they would touch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 500 });
    await page.goto("/viz-activity-lanes.html");
    const top = async (name: string) =>
      (await page.getByRole("button", { name }).boundingBox())?.y;

    await expect
      .poll(async () => (await top("Tue 06:00")) === (await top("to Piotr")))
      .toBe(true);
    await page.setViewportSize({ width: 300, height: 500 });
    await expect
      .poll(async () => (await top("Tue 06:00")) === (await top("to Piotr")))
      .toBe(false);
  });
});
