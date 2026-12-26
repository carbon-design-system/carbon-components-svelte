import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

// 1280 x 1024 at 400% zoom.
const ZOOMED = { width: 320, height: 256 };

/** The header's top edge in the window, after scrolling a long page. */
function scrolledTop(page: Page) {
  return page.evaluate(async () => {
    const main = document.querySelector("main") as HTMLElement;
    main.style.minHeight = "2000px";
    window.scrollTo(0, 400);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const header = document.querySelector(".bx--header") as HTMLElement;
    return Math.round(header.getBoundingClientRect().top);
  });
}

test("the header scrolls away in a short window only", async ({ page }) => {
  await page.setViewportSize(ZOOMED);
  await page.goto("/uishell.html");
  expect(await scrolledTop(page)).toBe(-400);

  // A phone held upright, and a wide window that is just as low.
  for (const viewport of [
    { width: 390, height: 664 },
    { width: 1280, height: 256 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/uishell.html");
    expect(await scrolledTop(page)).toBe(0);
  }
});

test("the header stays while a panel or the side nav is open", async ({
  page,
}) => {
  await page.setViewportSize(ZOOMED);
  await page.goto("/uishell.html");
  const profile = page.getByRole("button", { name: "Profile" });
  await profile.click();
  await expect(profile).toHaveAttribute("aria-expanded", "true");
  expect(await scrolledTop(page)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(profile).toHaveAttribute("aria-expanded", "false");
  expect(await scrolledTop(page)).toBe(-400);

  await page.goto("/uishell.html");
  const menu = page.locator(".bx--header__menu-toggle");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  expect(await scrolledTop(page)).toBe(0);
});
