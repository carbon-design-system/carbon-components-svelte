import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const field = ".bx--side-nav input";
const results = ".bx--side-nav-filter__results a";

test.describe("SideNavFilter", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 640 });
    await page.goto("/side-nav-filter.html");
    await page.locator(field).fill("data");
    await expect(page.locator(results)).toHaveCount(4);
  });

  testAxeInThemes();

  test("a page opens, and the nav shows it", async ({ page }) => {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("h1")).toHaveText("database-backups");
    await expect(page).toHaveURL(/#database-backups$/);
    await expect(page.locator(results)).toHaveCount(0);
    const link = page.getByRole("link", { name: "Database backups" });
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
  });

  test("links of the header are found only where the nav shows them", async ({
    page,
  }) => {
    await page.locator(field).fill("support");
    await expect(page.locator(results)).toHaveCount(0);
    await page.setViewportSize({ width: 400, height: 640 });
    await page.locator(".bx--header__menu-trigger").click();
    await page.locator(field).fill("");
    await page.locator(field).fill("support");
    await expect(page.locator(results)).toHaveText(["Support"]);
  });

  test("on a phone, a page closes the nav", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 640 });
    const nav = page.locator(".bx--side-nav");
    await page.locator(".bx--header__menu-trigger").click();
    await page.locator(field).fill("back");
    await page.keyboard.press("Enter");
    await expect(page.locator("h1")).toHaveText("database-backups");
    await expect(nav).toBeHidden();
    await expect(page.locator("main")).toBeFocused();
  });
});

test("SideNavFilter in a rail that opens with a press", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 640 });
  await page.goto("/side-nav-filter.html?rail=press");
  await page.getByRole("button", { name: "Find a page" }).click();
  await expect(page.locator(field)).toBeFocused();
  await page.keyboard.type("back");
  await page.keyboard.press("Enter");
  await expect(page.locator("h1")).toHaveText("database-backups");
  await expect(page.locator(field)).toHaveCount(0);
  const menu = page.getByRole("button", { name: "Storage and data" });
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  // The menu is open once the nav is wide again.
  await page.getByRole("button", { name: "Find a page" }).click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
});

test("SideNavFilter in a rail that opens on hover keeps its text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 640 });
  await page.goto("/side-nav-filter.html?rail=hover");
  await page.hover(".bx--side-nav");
  await page.locator(field).fill("back");
  await expect(page.locator(results)).toHaveCount(1);
  await page.locator(field).blur();
  await page.mouse.move(900, 400);
  await expect(page.locator(results)).toHaveCount(0);
  await page.hover(".bx--side-nav");
  await expect(page.locator(results)).toHaveCount(1);
});
