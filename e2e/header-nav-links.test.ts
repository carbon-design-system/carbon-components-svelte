import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("HeaderNav links", () => {
  test("Tab stops at each link, and in the list only while it is open", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/header-nav-links.html");
    const nav = page.getByRole("navigation", { name: "IBM Cloud" });
    const manage = nav.getByRole("button", { name: "Manage" });

    await nav.getByRole("link", { name: "Catalog" }).focus();
    await page.keyboard.press("Tab");
    await expect(nav.getByRole("link", { name: "Docs" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(manage).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(manage).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(nav.getByRole("link", { name: "Access" })).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(manage).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeFocused();
  });

  test("a closed menu shows that its page is open, and an open one shows which", async ({
    page,
  }) => {
    const mark = (selector: string) =>
      page
        .locator(selector)
        .filter({ visible: true })
        .first()
        .evaluate((node) => {
          const { content, width, borderBottomWidth } = getComputedStyle(
            node,
            "::after",
          );
          return content === "none" ? null : [width, borderBottomWidth];
        });
    const title = ".bx--header__menu-title";
    const item = ".bx--header__menu [aria-current=page]";

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/header-nav-links.html?current=Budgets");
    expect((await mark(title))?.[1]).toBe("3px");

    await page.getByRole("button", { name: "Manage" }).click();
    expect(await mark(title)).toBeNull();
    expect(await mark(item)).toEqual(["3px", "0px"]);

    await page.setViewportSize({ width: 375, height: 720 });
    await page.goto("/header-nav-links.html?current=Budgets");
    await page.getByRole("button", { name: "Open menu" }).click();
    expect(await mark(title)).toEqual(["3px", "0px"]);
  });

  for (const { place, width } of [
    { place: "header", width: 1280 },
    { place: "side nav", width: 375 },
  ]) {
    test(`the button has the box and text of the menu bar's item in the ${place}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 720 });
      const measure = async () => {
        if (width === 375) {
          await page.getByRole("button", { name: "Open menu" }).click();
        }
        return page.evaluate(() => {
          const trigger = [
            ...document.querySelectorAll<HTMLElement>(
              ".bx--header__menu-title",
            ),
          ].find((node) => node.offsetWidth > 0);
          if (!trigger) return null;
          const { font, color, backgroundColor } = getComputedStyle(trigger);
          const boxes = [trigger, ...trigger.children].map((node) => {
            const { x, y, width: w, height } = node.getBoundingClientRect();
            return [x, y, w, height];
          });
          return { font, color, backgroundColor, boxes };
        });
      };

      await page.goto("/header-nav-links.html?menubar");
      const menubar = await measure();
      expect(menubar).not.toBeNull();

      await page.goto("/header-nav-links.html");
      expect(await measure()).toEqual(menubar);
    });
  }
});
