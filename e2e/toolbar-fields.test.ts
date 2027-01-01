import { expect, test } from "./helpers/host";

const HEIGHTS = { default: 48, sm: 32, xs: 24 } as const;

for (const [size, height] of Object.entries(HEIGHTS)) {
  test(`fields and their skeletons are as high as a ${size} toolbar`, async ({
    page,
  }) => {
    await page.goto("/toolbar-fields.html");

    for (const [id, control] of [
      ["fields", "input, select, .bx--list-box, .bx--btn"],
      ["more", "input, .bx--list-box"],
      ["skeletons", ".bx--skeleton"],
    ]) {
      const toolbar = page.getByTestId(`${id}-${size}`);
      const heights = await toolbar
        .locator(control)
        .evaluateAll((controls) =>
          controls
            .filter((node) => !node.parentElement?.closest(".bx--list-box"))
            .map((node) => Math.round(node.getBoundingClientRect().height)),
        );
      expect.soft(new Set(heights), id).toEqual(new Set([height]));
      expect.soft((await toolbar.boundingBox())?.height, id).toBe(height);
    }
  });
}

test("the message of one field doesn't move the others", async ({ page }) => {
  await page.goto("/toolbar-fields.html");

  for (const size of Object.keys(HEIGHTS)) {
    const toolbar = page.getByTestId(`error-${size}`);
    const top = (await toolbar.boundingBox())?.y ?? 0;
    const tops = await toolbar
      .locator("input, .bx--list-box, .bx--btn")
      .evaluateAll((controls) =>
        controls.map((node) => node.getBoundingClientRect().y),
      );
    expect.soft(new Set(tops.map((y) => y - top)), size).toEqual(new Set([0]));
  }
});

test("a field with a smaller size of its own sits in the middle", async ({
  page,
}) => {
  await page.goto("/toolbar-fields.html");

  const toolbar = page.getByTestId("buttons-default");
  const bar = await toolbar.boundingBox();
  const field = await toolbar.getByPlaceholder("Own size").boundingBox();
  expect(field?.height).toBe(24);
  expect((field?.y ?? 0) - (bar?.y ?? 0)).toBe(12);
});

test("a menu is as high as its toolbar, and square", async ({ page }) => {
  await page.goto("/toolbar-fields.html");

  for (const [size, height] of Object.entries(HEIGHTS)) {
    const toolbar = page.getByTestId(`buttons-${size}`);
    const menu = await toolbar.locator(".bx--overflow-menu").boundingBox();
    expect.soft([menu?.width, menu?.height], size).toEqual([height, height]);
    expect.soft((await toolbar.boundingBox())?.height, size).toBe(height);
  }
});

test("a button in a group is as high as the field beside it", async ({
  page,
}) => {
  await page.goto("/toolbar-fields.html");

  const heights = await page
    .getByTestId("group")
    .locator("input, .bx--btn")
    .evaluateAll((controls) =>
      controls.map((node) => node.getBoundingClientRect().height),
    );
  expect(heights).toEqual([32, 32]);
});

test("a button keeps its padding in every toolbar", async ({ page }) => {
  await page.goto("/toolbar-fields.html");

  const paddings = await Promise.all(
    Object.keys(HEIGHTS).map((size) =>
      page
        .getByTestId(`buttons-${size}`)
        .getByRole("button", { name: "Add", exact: true })
        .evaluate((button) => getComputedStyle(button).paddingInlineStart),
    ),
  );
  expect(new Set(paddings).size).toBe(1);
});

test("a field in a popover or a dialog keeps its own height", async ({
  page,
}) => {
  await page.goto("/toolbar-fields.html");

  expect((await page.getByLabel("In a popover").boundingBox())?.height).toBe(
    40,
  );
  await page.getByRole("button", { name: "Open", exact: true }).click();
  expect((await page.getByLabel("In a dialog").boundingBox())?.height).toBe(40);
});
