import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("Figure has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/figure.html");
  await expect(page.getByTestId("table")).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });

  await page.getByTestId("table").getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await parity(page).toHold("axe", { include: ".bx--modal.is-visible" });
});

test("wide content scrolls in its own box, which takes focus only then", async ({
  page,
}) => {
  await page.goto("/figure.html");
  const box = page.getByTestId("wide").locator(".bx--figure__scroll");
  await expect(box).toHaveAttribute("tabindex", "0");
  await expect(box).toHaveAttribute("role", "region");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  await box.locator("svg").evaluate((svg) => svg.setAttribute("width", "100"));
  await expect(box).not.toHaveAttribute("tabindex");
});

test("actions that don't fit go into a menu, and Open works from there", async ({
  page,
}) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await page.goto("/figure.html?actions=4");
  const figure = page.getByTestId("table");
  const more = figure.getByRole("button", { name: "More" });
  await expect(more).toBeVisible();
  await expect(figure.getByRole("button", { name: "Copy" })).toBeVisible();

  await more.click();
  await page.getByRole("menuitem", { name: "Open" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
});
