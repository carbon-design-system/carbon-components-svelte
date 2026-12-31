import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tabs for open files", () => {
  test("the dot gives way to the dismiss button without moving the tabs", async ({
    page,
  }) => {
    await page.goto("/tabs-files.html");
    const tab = page.locator("#check");
    const item = page.locator(".bx--tabs__nav-item--unsaved");
    const dot = item.locator(".bx--tabs__unsaved-dot");
    const button = item.locator("button");
    const width = () => item.evaluate((node) => node.offsetWidth);

    await expect(dot).toHaveCSS("opacity", "1");
    await expect(button).toHaveCSS("opacity", "0");
    const before = await width();

    await tab.hover();
    await expect(dot).toHaveCSS("opacity", "0");
    await expect(button).toHaveCSS("opacity", "1");
    expect(await width()).toBe(before);

    await button.click();
    await expect(tab).toHaveCount(0);
  });

  test("the list brings a tab into view and goes away once the tabs fit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await page.goto("/tabs-files.html?variant=many");
    const list = page.getByRole("combobox", { name: "All tabs" });
    await expect(list).toContainText("20");

    await list.click();
    await page.keyboard.type("bollard");
    await page.keyboard.press("Enter");

    const tab = page.locator("#bollard");
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(tab).toBeInViewport({ ratio: 1 });

    await page.setViewportSize({ width: 4000, height: 600 });
    await expect(list).toHaveCount(0);
    await page.setViewportSize({ width: 900, height: 600 });
    await expect(list).toContainText("20");
  });

  for (const query of ["list", "scroll", "list&rtl", "scroll&rtl"]) {
    test(`an unsaved tab out of view doesn't widen the page (${query})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 760, height: 600 });
      await page.goto(`/tabs-files.html?variant=many&unsaved=bollard&${query}`);
      await expect(page.locator("#bollard")).toContainText("not saved");
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(over).toBe(0);
    });
  }

  test("keeps the selected tab in view when the row gets narrower", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.goto("/tabs-files.html?variant=many&selected=berth");
    const list = page.getByRole("combobox");
    await expect(list).toBeVisible();

    // The end of the tab, with its button, against the start of the list's.
    const room = async () => {
      const edges = await Promise.all([
        list.evaluate((node) => node.getBoundingClientRect().left),
        page
          .locator("li:has(> #berth)")
          .evaluate((node) => node.getBoundingClientRect().right),
      ]);
      return Math.round(edges[0] - edges[1]);
    };
    expect(await room()).toBeGreaterThanOrEqual(0);

    // As when the list's button arrives late.
    await page.setViewportSize({ width: 860, height: 600 });
    await expect.poll(room).toBeGreaterThanOrEqual(0);
  });

  for (const query of ["", "variant=many"]) {
    test(`has no detectable accessibility violations (${query || "files"})`, async ({
      page,
    }) => {
      await page.goto(`/tabs-files.html?${query}`);
      await expect(page.getByRole("tablist")).toBeVisible();
      if (query) {
        await page.getByRole("combobox").click();
        await expect(page.getByRole("option").first()).toBeVisible();
      }
      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
