import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/data-table-loading.html");
});

test("a loading DataTable has no detectable accessibility violations", async ({
  page,
}) => {
  await expect(
    page
      .getByTestId("refresh")
      .getByRole("cell", { name: "PO-4120", exact: true }),
  ).toBeVisible();
  await parity(page).toHold("axe", {
    include: "#app",
    // The rows are paler until the new ones arrive.
    exclude: ".bx--data-table--refreshing",
  });
});

test("the rows are paler during a refresh, and the headers are not", async ({
  page,
}) => {
  const table = page.getByTestId("refresh");
  await expect(table.locator("tbody")).toHaveCSS("opacity", "0.7");
  await expect(table.locator("thead")).toHaveCSS("opacity", "1");
  await expect(page.getByTestId("first").locator("tbody")).toHaveCSS(
    "opacity",
    "1",
  );
});

test("the first skeleton blocks wait for a slow answer", async ({ page }) => {
  const opacities = await page.getByTestId("first").evaluate((el) => {
    const block = el.querySelector("tbody span");
    const fade = block?.getAnimations()[0];
    if (!block || !fade) throw new Error("no fade");
    fade.pause();
    return [0, 190, 400].map((time) => {
      fade.currentTime = time;
      return getComputedStyle(block).opacity;
    });
  });
  expect(opacities).toEqual(["0", "0", "1"]);
});

test("an InlineLoading sits at the end of the toolbar", async ({ page }) => {
  const gap = await page.getByTestId("refresh").evaluate((el) => {
    const toolbar = el.querySelector(".bx--toolbar-content");
    const text = el.querySelector(".bx--inline-loading__text");
    if (!toolbar || !text) throw new Error("missing node");
    return (
      toolbar.getBoundingClientRect().right - text.getBoundingClientRect().right
    );
  });
  expect(gap).toBe(16);
});
