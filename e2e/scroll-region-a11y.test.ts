import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.goto("/scroll-region-a11y.html");
});

test("a named VirtualList is a keyboard-scrollable region", async ({
  page,
}) => {
  const list = page.getByRole("region", { name: "Events" });
  await expect(list).toHaveAttribute("tabindex", "0");
  await page.getByTestId("before-list").focus();
  await page.keyboard.press("Tab");
  await expect(list).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect
    .poll(() => list.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
});

test("VirtualList preserves consumer semantics and leaves the external scroller responsible", async ({
  page,
}) => {
  const interactive = page.getByTestId("interactive-list");
  await expect(interactive).not.toHaveAttribute("role");
  await expect(interactive).not.toHaveAttribute("tabindex");
  await page.getByTestId("before-rows").focus();
  await page.keyboard.press("Tab");
  await expect(
    interactive.getByRole("button", { name: "Line 0" }),
  ).toBeFocused();

  await expect(page.getByRole("region", { name: "Records" })).toHaveAttribute(
    "tabindex",
    "0",
  );
  const explicit = page.getByTestId("explicit-list");
  await expect(explicit).toHaveAttribute("role", "group");
  await expect(explicit).toHaveAttribute("aria-label", "Authored list");
  await expect(explicit).toHaveAttribute("tabindex", "-1");

  const external = page.getByTestId("external-list");
  await expect(external).not.toHaveAttribute("role");
  await expect(external).not.toHaveAttribute("tabindex");
  await expect(external).not.toHaveAttribute("aria-label");
});

test("an overflowing Prose code block is a named keyboard-scrollable region", async ({
  page,
}) => {
  const pre = page.getByTestId("default-code");
  await expect(pre).toHaveAttribute("tabindex", "0");
  await expect(pre).toHaveAttribute("role", "region");
  await expect(pre).toHaveAttribute("aria-label", "Code");
  await page.getByTestId("before-code").focus();
  await page.keyboard.press("Tab");
  await expect(pre).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => pre.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
});

test("Prose keeps its own adjustable name and only removes generated attributes", async ({
  page,
}) => {
  const custom = page.getByTestId("custom-code");
  const nested = page.getByTestId("nested-code");
  const manual = page.getByTestId("manual-code");
  const customRole = page.getByTestId("custom-role");
  const later = page.getByTestId("authored-later");

  await expect(custom).toHaveAttribute("aria-label", "Command");
  await expect(nested).toHaveAttribute("aria-label", "Nested command");
  await expect(manual).not.toHaveAttribute("aria-label");
  await expect(manual).toHaveAttribute("aria-labelledby", "manual-code-name");
  await expect(manual).toHaveAttribute("tabindex", "-1");
  await expect(customRole).toHaveAttribute("role", "note");
  await expect(customRole).toHaveAttribute("aria-label", "Authored role");
  await expect(later).toHaveAttribute("aria-label", "Command");

  await page.getByTestId("change-label").click();
  await expect(custom).toHaveAttribute("aria-label", "Terminal command");
  await expect(nested).toHaveAttribute("aria-label", "Nested command");
  await page.getByTestId("author-label").click();
  await expect(later).toHaveAttribute("aria-label", "Authored later");

  await page.getByTestId("expand-code").click();
  await expect(custom).not.toHaveAttribute("tabindex");
  await expect(custom).not.toHaveAttribute("role");
  await expect(custom).not.toHaveAttribute("aria-label");
  await expect(manual).toHaveAttribute("role", "region");
  await expect(manual).toHaveAttribute("aria-labelledby", "manual-code-name");
  await expect(manual).toHaveAttribute("tabindex", "-1");
  await expect(customRole).toHaveAttribute("role", "note");
  await expect(customRole).toHaveAttribute("aria-label", "Authored role");
  await expect(customRole).toHaveAttribute("tabindex", "-1");
  await expect(later).toHaveAttribute("aria-label", "Authored later");
});
