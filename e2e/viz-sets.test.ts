import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz sets", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1300 });
    await page.goto("/viz-sets.html");
    await expect(page.getByTestId("sets")).toBeVisible();
  });

  testAxeInThemes();

  test("all bars have one scale, whatever the width of their number", async ({
    page,
  }) => {
    const units = await page
      .getByTestId("sets")
      .evaluate((figure) =>
        [...figure.querySelectorAll("tbody tr")].map(
          (row) =>
            row.querySelector(".bx--viz-upset__bar").getBoundingClientRect()
              .width / Number(row.lastElementChild.textContent),
        ),
      );
    expect(Math.max(...units) - Math.min(...units)).toBeLessThan(0.05);
  });

  test("a plot of six sets fits on a phone, and its bars keep their room", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    const plot = page.getByTestId("sets-many");
    const room = () =>
      plot.evaluate((figure) => {
        const table = figure.querySelector("table").getBoundingClientRect();
        const bars = [...figure.querySelectorAll(".bx--viz-upset__bar")];
        return {
          isIn: table.width <= figure.clientWidth,
          hasRoom:
            Math.max(...bars.map((bar) => bar.getBoundingClientRect().width)) >
            48,
        };
      });
    await expect.poll(room).toEqual({ isIn: true, hasRoom: true });
  });

  test("names of sets stand upright when one has no room, and turn back", async ({
    page,
  }) => {
    const plot = page.getByTestId("sets");
    const names = () =>
      plot.evaluate((figure) =>
        [...figure.querySelectorAll(".bx--viz-upset__set-name")].map((name) => {
          const { width, height } = name.getBoundingClientRect();
          return {
            isUpright: height > width,
            isCut:
              name.scrollWidth > name.clientWidth ||
              name.scrollHeight > name.clientHeight,
          };
        }),
      );
    const all = (isUpright: boolean) =>
      Array.from({ length: 4 }, () => ({ isUpright, isCut: false }));
    await expect.poll(names).toEqual(all(false));
    await page.setViewportSize({ width: 320, height: 900 });
    await expect.poll(names).toEqual(all(true));
    await page.setViewportSize({ width: 1360, height: 1300 });
    await expect.poll(names).toEqual(all(false));
  });

  test("words of each color hold 4.5:1 in all themes", async ({ page }) => {
    const least = (theme: string) =>
      page.getByTestId("cloud").evaluate((figure, name) => {
        document.documentElement.setAttribute("theme", name);
        const context = document.createElement("canvas").getContext("2d");
        const luminance = (color: string) => {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map(
            (part) => {
              const value = part / 255;
              return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            },
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const page = luminance(getComputedStyle(document.body).backgroundColor);
        const part = figure.querySelector<SVGElement>(".bx--viz-cloud__part");
        const word = part.querySelector("text");
        const color = part.style.getPropertyValue("--bx-viz-color");
        const ratios = Array.from({ length: 14 }, (_, i) => {
          const index = String(i + 1).padStart(2, "0");
          part.style.setProperty(
            "--bx-viz-color",
            color.replace(/distinct-\d\d/, `distinct-${index}`),
          );
          const own = luminance(getComputedStyle(word).fill);
          return (Math.max(own, page) + 0.05) / (Math.min(own, page) + 0.05);
        });
        part.style.setProperty("--bx-viz-color", color);
        return new Set(ratios).size > 10 ? Math.min(...ratios) : 0;
      }, theme);
    for (const theme of ["white", "g10", "g80", "g90", "g100"])
      expect(await least(theme)).toBeGreaterThanOrEqual(4.45);
  });

  test("the whole row takes the pointer, and shows the focus", async ({
    page,
  }) => {
    const plot = page.getByTestId("sets-selectable");
    const row = plot.locator("tbody tr").nth(1);
    const { x, y, width, height } = await row.boundingBox();
    await page.mouse.click(
      Math.round(x + width - 40),
      Math.round(y + height / 2),
    );
    await expect(page.getByTestId("selected")).toHaveText("carrier, 1");

    await page.getByRole("button", { name: "Carrier only" }).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("selected")).toHaveText("customs+carrier, 2");
    const outline = await plot
      .locator("tbody tr")
      .nth(2)
      .evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).toBe("solid");
  });

  test("words are drawn where the layout puts them, in any width", async ({
    page,
  }) => {
    const faults = () =>
      page.getByTestId("cloud").evaluate((figure) => {
        const plot = figure
          .querySelector(".bx--viz-chart__plot")
          .getBoundingClientRect();
        // The inked middle of a line, since the boxes of two lines overlap.
        const boxes = [...figure.querySelectorAll(".bx--viz-cloud__part")].map(
          (part) => {
            const text = part.querySelector("text");
            const { left, right, top, height } = text.getBoundingClientRect();
            return {
              text: text.textContent,
              left,
              right,
              top: top + height * 0.25,
              bottom: top + height * 0.75,
            };
          },
        );
        return boxes.flatMap((a, i) => [
          ...(a.left < plot.left || a.right > plot.right ? [a.text] : []),
          ...boxes
            .slice(i + 1)
            .filter(
              (b) =>
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom,
            )
            .map((b) => `${a.text}, ${b.text}`),
        ]);
      });
    await expect.poll(faults).toEqual([]);
    await page.setViewportSize({ width: 360, height: 900 });
    await expect.poll(faults).toEqual([]);
  });

  test("the pointer takes the word it is on, and says what it stands for", async ({
    page,
  }) => {
    const chart = page.getByTestId("cloud");
    const { x, y, width, height } = await chart
      .locator(".bx--viz-cloud__word", { hasText: "late" })
      .first()
      .boundingBox();
    await page.mouse.move(
      Math.round(x + width / 2),
      Math.round(y + height / 2),
    );
    const tooltip = chart.locator(".bx--viz-chart-tooltip");
    await expect(tooltip).toContainText("late");
    await expect(tooltip).toContainText("Bad");
    await expect(tooltip).toContainText("131");
    await expect(chart.locator(".bx--viz-cloud__part--active")).toHaveText(
      "late",
    );
  });
});
