import { expect, test } from "./helpers/host";

/**
 * Sliders fit a container narrower than their 200px track plus labels
 * and number inputs, keep the 200px track where there's room (also in a
 * container sized to its content), and still fill the row with
 * fullWidth. Where even the shortest track leaves no room for the number
 * input, the input moves to a second line.
 */
test("sliders fit their container", async ({ page }) => {
  await page.goto("/slider-fit.html");

  const fits = [
    "slider-200",
    "invalid-200",
    "range-200",
    "slider-320",
    "range-320",
    "slider-600",
    "range-600",
  ];
  for (const id of fits) {
    const box = page.getByTestId(id);
    const right = await box.evaluate((el) => {
      const edge = el.getBoundingClientRect().right;
      return Math.max(
        ...[...el.querySelectorAll(".bx--slider-container *")].map(
          (child) => child.getBoundingClientRect().right - edge,
        ),
      );
    });
    expect.soft(right, `${id} stays inside`).toBeLessThanOrEqual(0.5);
  }

  const track = (id: string) =>
    page.getByTestId(id).locator(".bx--slider").boundingBox();
  expect((await track("slider-600"))?.width).toBeCloseTo(200, 0);
  expect((await track("content-sized"))?.width).toBeCloseTo(200, 0);
  expect((await track("full-600"))?.width).toBeGreaterThan(400);
});

test("both inputs of a range go under the track where one line is too narrow @webkit", async ({
  page,
}) => {
  await page.goto("/slider-fit.html");
  const range = page.getByTestId("range-resized");
  const errors = await page.evaluateHandle(() => {
    const messages: string[] = [];
    window.addEventListener("error", (event) => messages.push(event.message));
    return messages;
  });

  const layout = () =>
    range.evaluate((node) => {
      const box = (selector: string) => {
        const element = node.querySelector(selector);
        if (!element) throw new Error(selector);
        return element.getBoundingClientRect();
      };
      const line = box(".bx--slider-container");
      const track = box(".bx--slider");
      const lower = box(".bx--slider-text-input--lower");
      const upper = box(".bx--slider-text-input--upper");
      return {
        areLevel: lower.top === upper.top,
        areUnder: lower.top >= track.bottom && upper.top >= track.bottom,
        areAtEnds:
          Math.abs(lower.left - line.left) < 1 &&
          Math.abs(upper.right - line.right) < 1,
      };
    });
  const resize = (width: number) =>
    range.evaluate((node, value) => {
      (node as HTMLElement).style.width = `${value}px`;
    }, width);
  const oneLine = { areLevel: true, areUnder: false, areAtEnds: true };
  const twoLines = { ...oneLine, areUnder: true };

  await expect.poll(layout).toEqual(oneLine);
  await resize(288);
  await expect.poll(layout).toEqual(twoLines);
  await resize(330);
  await expect.poll(layout).toEqual(oneLine);

  await page.getByRole("button", { name: "Longer label" }).click();
  await expect.poll(layout).toEqual(twoLines);
  expect(await errors.evaluate((messages) => messages)).toEqual([]);
});
