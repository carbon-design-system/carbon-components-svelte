import { expect, test } from "./helpers/host";

/**
 * An ActionSet narrower than 10rem a button stacks its buttons, primary
 * first, rather than squeezing their labels to a letter a line, as does an
 * `xl` one below 42rem. Wider, the buttons share one row. `disableStacking`
 * keeps the row.
 */
const layout = (page, testId: string) =>
  page
    .getByTestId(testId)
    .locator(".bx--btn")
    .evaluateAll((all) => {
      // Not the buttons of a closed popover.
      const buttons = all.filter((b) => b.getClientRects().length > 0);
      const setWidth = buttons[0]
        .closest(".bx--action-set")
        ?.getBoundingClientRect().width;
      const boxes = buttons.map((b) => b.getBoundingClientRect());
      const order = [...buttons]
        .sort(
          (a, b) =>
            a.getBoundingClientRect().top - b.getBoundingClientRect().top,
        )
        .map((b) => b.textContent?.trim());
      return {
        rows: new Set(boxes.map((b) => Math.round(b.top))).size,
        fullWidth: boxes.every(
          (b) => Math.round(b.width) === Math.round(setWidth ?? 0),
        ),
        first: order[0],
        widths: boxes.map((b) => Math.round(b.width)),
      };
    });

test("a narrow ActionSet stacks its buttons, primary first", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/action-set-fit.html");
  // Two buttons stack below 20rem, so 320px still holds them in a row.
  for (const [count, width] of [
    [2, 240],
    [3, 320],
    [4, 320],
  ]) {
    const narrow = await layout(page, `set-${count}-${width}`);
    expect.soft(narrow, `${count} at ${width}px`).toMatchObject({
      rows: count,
      fullWidth: true,
      first: "Save",
    });
  }
  expect.soft((await layout(page, "set-2-320")).rows, "2 at 320px").toBe(1);
  for (const count of [2, 3, 4]) {
    const wide = await layout(page, `set-${count}-1000`);
    expect.soft(wide.rows, `${count} at 1000px`).toBe(1);
  }
  expect((await layout(page, "set-fixed-320")).rows).toBe(1);
});

test("an xl ActionSet stacks on a phone, and a wrapped button takes a button's share", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/action-set-fit.html");
  expect.soft(await layout(page, "set-xl-390")).toMatchObject({
    first: "Approve 240 lines",
    widths: [390, 390],
  });
  expect.soft(await layout(page, "set-xl-800")).toMatchObject({
    rows: 1,
    widths: [200, 200],
  });
  expect.soft(await layout(page, "set-wrapped-xl-390")).toMatchObject({
    first: "Approve",
    widths: [390, 390],
  });
  expect.soft(await layout(page, "set-wrapped-xl-800")).toMatchObject({
    rows: 1,
    widths: [200, 200],
  });
  expect.soft(await layout(page, "set-wrapped-lg-390")).toMatchObject({
    rows: 1,
    widths: [195, 195],
  });
  expect(await layout(page, "set-wrapped-lg-800")).toMatchObject({
    rows: 1,
    widths: [400, 400],
  });
});

test("three lg actions stack before a word in a label breaks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/action-set-fit.html");
  expect.soft(await layout(page, "set-ghost-lg-520")).toMatchObject({
    fullWidth: true,
    first: "Test the brakes",
  });
  expect((await layout(page, "set-ghost-lg-800")).rows).toBe(1);
});
