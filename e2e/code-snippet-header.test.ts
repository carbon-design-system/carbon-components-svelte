import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("CodeSnippet header", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/code-snippet-header.html");
  });

  const files = (page: import("statius/test").Page) =>
    page.getByTestId("snippet-files");

  test("has no detectable accessibility violations", async ({ page }) => {
    await parity(page).toHold("axe", { include: "#app" });

    await files(page).getByRole("tab", { name: "long.txt" }).click();
    await files(page).getByRole("button", { name: "Show more" }).click();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("names the code by its title or its tab", async ({ page }) => {
    await expect(
      page.getByTestId("snippet-title").getByRole("textbox"),
    ).toHaveAccessibleName("src/App.svelte");
    await expect(files(page).getByRole("tabpanel")).toHaveAccessibleName(
      "App.svelte",
    );
  });

  test("selects a file with the arrow keys and leaves the tab stop on it", async ({
    page,
  }) => {
    const tabs = files(page).getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(files(page).getByRole("tabpanel")).toContainText("new App(");
    await expect(page.getByTestId("changes")).toHaveText("main.ts");

    // Tab leaves the strip for the panel.
    await page.keyboard.press("Tab");
    await expect(files(page).getByRole("tabpanel")).toBeFocused();
  });

  test("flips the arrow keys in right-to-left, with the chrome", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const tabs = files(page).getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.nth(1)).toBeFocused();
    // The first tab is at the inline start, the right; the code stays left to right.
    const [first, second] = await Promise.all([
      tabs.first().boundingBox(),
      tabs.nth(1).boundingBox(),
    ]);
    expect(first?.x).toBeGreaterThan(second?.x ?? Number.POSITIVE_INFINITY);
    expect(
      await files(page)
        .getByRole("tabpanel")
        .evaluate((panel) => getComputedStyle(panel).direction),
    ).toBe("ltr");
  });

  test("offers the expand control for the selected file's rows", async ({
    page,
  }) => {
    const more = files(page).getByRole("button", { name: "Show more" });
    await expect(more).toHaveCount(0);
    await files(page).getByRole("tab", { name: "long.txt" }).click();
    await expect(more).toBeVisible();
    await files(page).getByRole("tab", { name: "App.svelte" }).click();
    await expect(more).toHaveCount(0);
  });

  test("colors each file in its own language through the syntax subpackage", async ({
    page,
  }) => {
    const supported = await page.evaluate(() => "highlights" in CSS);
    test.skip(!supported, "No CSS Custom Highlight API");
    const sizes = () =>
      page.evaluate(() => ({
        definition: CSS.highlights.get("syntax-definition-keyword")?.size ?? 0,
        property: CSS.highlights.get("syntax-property-name")?.size ?? 0,
      }));
    await expect.poll(sizes).toEqual({ definition: 1, property: 0 });
    await page
      .getByTestId("snippet-syntax")
      .getByRole("tab", { name: "style.css" })
      .click();
    await expect.poll(sizes).toEqual({ definition: 0, property: 1 });
  });

  test("keeps the copy button inside the header", async ({ page }) => {
    const [header, copy] = await Promise.all([
      files(page).locator(".bx--snippet__header").boundingBox(),
      files(page).locator(".bx--copy-btn").boundingBox(),
    ]);
    expect(copy?.y).toBeGreaterThanOrEqual(header?.y ?? 0);
    expect((copy?.y ?? 0) + (copy?.height ?? 0)).toBeLessThanOrEqual(
      (header?.y ?? 0) + (header?.height ?? 0),
    );
  });

  test("drops the copy button's room from the code under a header", async ({
    page,
  }) => {
    const inline = (testId: string) =>
      page.getByTestId(testId).evaluate((root) => {
        const pre = getComputedStyle(root.querySelector("pre") as Element);
        return [pre.paddingLeft, pre.paddingRight];
      });

    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      expect(await inline("snippet-title"), dir).toEqual(["0px", "0px"]);
      expect(await inline("snippet-files"), dir).toEqual(["0px", "0px"]);
      // Without a header, the room stays on the copy button's side.
      expect(await inline("snippet-plain"), dir).toEqual(
        dir === "rtl" ? ["40px", "0px"] : ["0px", "40px"],
      );
    }
  });

  test("drops the header's copy button room with hideCopyButton", async ({
    page,
  }) => {
    const inline = (testId: string) =>
      page.getByTestId(testId).evaluate((root) => {
        const header = root.querySelector(".bx--snippet__header") as Element;
        const { paddingLeft, paddingRight } = getComputedStyle(header);
        return [paddingLeft, paddingRight];
      });

    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      expect(await inline("snippet-no-copy"), dir).toEqual(["0px", "0px"]);
      // With the button, the room stays on its side.
      expect(await inline("snippet-title"), dir).toEqual(
        dir === "rtl" ? ["40px", "0px"] : ["0px", "40px"],
      );
    }
  });

  test("truncates a long title inside the header, and scrolls long tabs", async ({
    page,
  }) => {
    const title = page
      .getByTestId("snippet-long-title")
      .locator(".bx--snippet__title");
    const measure = () =>
      page.getByTestId("narrow").evaluate((root) => {
        const header = root.querySelector(".bx--snippet__header") as Element;
        const title = header.querySelector(".bx--snippet__title") as Element;
        const tabs = root.querySelector(".bx--snippet__tabs") as Element;
        const tab = tabs.querySelector(".bx--snippet__tab") as Element;
        const box = header.getBoundingClientRect();
        const { paddingLeft, paddingRight } = getComputedStyle(header);
        const text = title.getBoundingClientRect();
        return {
          ellipsis: getComputedStyle(title).textOverflow,
          truncated: title.scrollWidth > title.clientWidth,
          inside:
            text.left >= box.left + Number.parseFloat(paddingLeft) - 0.5 &&
            text.right <= box.right - Number.parseFloat(paddingRight) + 0.5,
          tabsScroll: tabs.scrollWidth > tabs.clientWidth,
          tabTruncated: tab.scrollWidth > tab.clientWidth,
        };
      });

    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      expect(await measure(), dir).toEqual({
        ellipsis: "ellipsis",
        truncated: true,
        inside: true,
        tabsScroll: true,
        tabTruncated: false,
      });
    }

    await title.hover();
    await expect(title).toHaveAttribute(
      "title",
      "packages/notifications/src/preferences/NotificationPreferences.svelte",
    );
  });

  test("reveals the selected file in its tab row on mount and on an external change", async ({
    page,
  }) => {
    const tabs = page.getByTestId("snippet-long-tabs").getByRole("tablist");
    const visibleFile = () =>
      tabs.evaluate((row) => {
        const tab = row.querySelector('[aria-selected="true"]');
        if (!tab) return null;
        const box = row.getBoundingClientRect();
        const { left, right } = tab.getBoundingClientRect();
        return left >= box.left - 1 && right <= box.right + 1
          ? tab.textContent
          : null;
      });

    await expect.poll(visibleFile).toBe("notification-preferences.test.ts");
    const first = page.getByRole("button", { name: "Show first file" });
    await first.focus();
    const before = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Enter");
    await expect.poll(visibleFile).toBe("NotificationPreferences.svelte");
    await expect(first).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test("marks the selected tab by more than color in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const [selected, other] = await Promise.all([
      files(page)
        .getByRole("tab", { name: "App.svelte" })
        .evaluate((tab) => getComputedStyle(tab).borderBlockEndWidth),
      files(page)
        .getByRole("tab", { name: "main.ts" })
        .evaluate((tab) => getComputedStyle(tab).borderBlockEndWidth),
    ]);
    expect([selected, other]).toEqual(["2px", "0px"]);
  });
});
