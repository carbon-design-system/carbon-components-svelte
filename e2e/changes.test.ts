import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

for (const [name, theme] of [
  ["White", "white"],
  ["Gray 100", "g100"],
] as const) {
  test(`ValueChange and TextChange have no detectable accessibility violations (${name})`, async ({
    page,
  }) => {
    await page.goto(`/changes.html?theme=${theme}`);
    await expect(page.getByTestId("open")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
}

test("the arrow of a ValueChange points to the new value in right-to-left", async ({
  page,
}) => {
  await page.goto("/changes.html");
  const arrow = page.getByTestId("rtl").locator("svg");
  await expect(arrow).toHaveCSS("transform", "matrix(-1, 0, 0, 1, 0, 0)");
});

test("TextChange marks words without color in high contrast", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/changes.html");
  const added = page.getByTestId("closed").locator("ins").first();
  await expect(added).toHaveCSS("text-decoration-line", "underline");
});
