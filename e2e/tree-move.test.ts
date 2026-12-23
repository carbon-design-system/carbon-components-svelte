import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const label = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"] > .bx--tree-node__label`);
const follower = (page: Page) => page.locator(".bx--tree-move__label");
const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id="${id}"]`);

/** A point in a row, `x` and `y` from 0 to 1. */
async function pointIn(page: Page, id: string, x = 0.5, y = 0.5) {
  const box = await label(page, id).boundingBox();
  if (!box) throw new Error(`no row ${id}`);
  return [box.x + box.width * x, box.y + box.height * y] as const;
}

async function drag(page: Page, id: string) {
  const [x, y] = await pointIn(page, id);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 5, y);
  await expect(follower(page)).toBeVisible();
}

async function over(page: Page, id: string, x?: number, y?: number) {
  await page.mouse.move(...(await pointIn(page, id, x, y)));
}

const levels = (page: Page) =>
  page
    .getByRole("treeitem")
    .evaluateAll((rows) =>
      rows
        .filter((el) => !el.closest(".bx--tree-node--hidden"))
        .map((el) => `${el.ariaLevel} ${el.getAttribute("data-tree-row-id")}`),
    );

for (const mode of ["recursive", "virtual"]) {
  test(`a node goes into the branch it's dropped on (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-move.html?mode=${mode}`);
    await drag(page, "map");
    await over(page, "secrets");
    await expect(follower(page)).toHaveText(/config-map\.yaml\s*to Secrets/);
    await expect(label(page, "secrets")).toHaveAttribute("data-tree-drop", "");
    await page.mouse.up();

    await expect(row(page, "map")).toBeFocused();
    await expect(row(page, "map")).toHaveAttribute("aria-level", "3");
    // A drag isn't a click.
    await expect(row(page, "map")).toHaveAttribute("aria-selected", "false");
    await expect(follower(page)).toHaveCount(0);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(row(page, "map")).toBeFocused();
    expect((await levels(page)).slice(1, 4)).toEqual([
      "2 config",
      "3 map",
      "3 policy",
    ]);
  });

  test(`a closed branch opens under a drag, and closes when it goes on (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/tree-move.html?mode=${mode}`);
    await drag(page, "schedule");
    await over(page, "deploy");
    await expect(row(page, "deploy")).toHaveAttribute("aria-expanded", "true");
    await over(page, "secrets");
    await page.mouse.up();
    await expect(row(page, "schedule")).toBeFocused();
    await expect(row(page, "deploy")).toHaveAttribute("aria-expanded", "false");
  });
}

test("Escape ends a drag, and only the drag", async ({ page }) => {
  await page.goto("/tree-move.html");
  const before = await levels(page);
  await drag(page, "map");
  await over(page, "secrets");
  await page.keyboard.press("Escape");
  await expect(follower(page)).toHaveCount(0);
  await page.mouse.up();
  expect(await levels(page)).toEqual(before);
});

test("the label says why a node can't go there", async ({ page }) => {
  await page.goto("/tree-move.html");
  await drag(page, "map");
  await over(page, "production");
  await expect(follower(page)).toHaveText(/production is locked/);
  await over(page, "deploy");
  await expect(follower(page)).toHaveText(/config-map\.yaml is already there/);
  await page.mouse.up();
  await expect(page.getByRole("status").first()).toContainText(
    "config-map.yaml is already there",
  );
});

for (const query of ["ordered", "ordered&rtl"]) {
  test(`the pointer picks the level at the end of a branch (${query})`, async ({
    page,
  }) => {
    await page.goto(`/tree-move.html?${query}`);
    const start = query.includes("rtl") ? 0.99 : 0.01;
    const line = page.locator(".bx--tree-move__line");
    await drag(page, "map");

    await over(page, "schedule", 0.5, 0.9);
    const inside = await line.boundingBox();
    await over(page, "schedule", start, 0.9);
    await expect(follower(page)).toHaveText(/to payments-core/);
    const outside = await line.boundingBox();
    if (!inside || !outside) throw new Error("no line");
    expect(Math.round(outside.width - inside.width)).toBe(16);
    expect(outside.x - inside.x).toBeCloseTo(start < 0.5 ? -16 : 0, 0);

    await page.mouse.up();
    await expect(row(page, "map")).toBeFocused();
    expect((await levels(page)).slice(0, 6)).toEqual([
      "1 payments",
      "2 config",
      "3 policy",
      "3 schedule",
      "2 map",
      "2 secrets",
    ]);
  });
}

test("a drag at the edge scrolls the box around the tree", async ({ page }) => {
  await page.goto("/tree-move.html?long=60&height=16rem");
  const top = () =>
    page
      .getByRole("tree")
      .evaluate((tree) => tree.parentElement?.scrollTop ?? 0);
  const box = await page
    .getByRole("tree")
    .evaluate((tree) => tree.parentElement?.getBoundingClientRect().toJSON());
  await drag(page, "map");
  await page.mouse.move(box.x + 60, box.bottom - 4);
  await expect.poll(top).toBeGreaterThan(200);
  await page.mouse.move(box.x + 60, box.top + 128);
  const still = await top();
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => done(null))),
  );
  expect(await top()).toBe(still);
  await page.keyboard.press("Escape");
  await page.mouse.up();
});

test("the dialog moves a node, and gives the focus back to it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/tree-move.html");
  const open = async () => {
    await row(page, "map").focus();
    await page.keyboard.press("Shift+F10");
    await page.keyboard.press("Enter");
  };
  const dialog = page.getByRole("dialog", { name: "Move config-map.yaml" });

  await open();
  await expect(dialog.getByRole("treeitem").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(row(page, "map")).toBeFocused();

  await open();
  await dialog.getByText("Secrets").click();
  await dialog.getByRole("button", { name: "Move" }).click();
  await expect(dialog).toBeHidden();
  await expect(row(page, "map")).toBeFocused();
  expect((await levels(page)).slice(2, 6)).toEqual([
    "3 policy",
    "3 schedule",
    "2 secrets",
    "3 map",
  ]);
});
