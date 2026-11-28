import { expect, test } from "./helpers/host";

test.describe("Dropdown", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dropdown.html");
  });

  test("renders with label", async ({ page }) => {
    await expect(page.getByText("Choose an option")).toBeVisible();
  });

  test("can be located by getByLabel when labelText is set", async ({
    page,
  }) => {
    const trigger = page.getByLabel("Contact");
    await expect(trigger).toBeVisible();
    await trigger.click();
    await expect(page.getByRole("listbox")).toBeVisible();
  });

  test("can be located and interacted with by data-testid", async ({
    page,
  }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await expect(trigger).toBeVisible();
    await trigger.click();
    await page.getByRole("option", { name: "Email" }).click();
    await expect(trigger).toContainText("Email");
  });

  test("opens menu on click", async ({ page }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.click();
    const menu = page.locator(".bx--list-box__menu");
    await expect(menu).toBeVisible();
  });

  test("selects item from dropdown", async ({ page }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.click();
    await page.getByRole("option", { name: "Slack" }).click();
    await expect(trigger).toContainText("Slack");
  });

  test("opens menu with Enter key", async ({ page }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
  });

  test("opens menu with ArrowDown and navigates with Arrow keys", async ({
    page,
  }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(trigger).toContainText("Email");
  });

  test("opens closed menu with Alt+ArrowDown without moving the highlight", async ({
    page,
  }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.focus();
    await expect(page.locator(".bx--list-box__menu")).not.toBeVisible();

    await page.keyboard.press("Alt+ArrowDown");

    await expect(page.locator(".bx--list-box__menu")).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-activedescendant", "");
  });

  test("closes open menu with Alt+ArrowUp", async ({ page }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.click();
    await expect(page.locator(".bx--list-box__menu")).toBeVisible();

    await page.keyboard.press("Alt+ArrowUp");

    await expect(page.locator(".bx--list-box__menu")).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });

  test("closes menu with Escape", async ({ page }) => {
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    await trigger.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).not.toBeVisible();
  });

  test("turns the chevron at once under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const trigger = page.getByTestId("dropdown-contact").getByRole("combobox");
    const chevron = () =>
      trigger.evaluate((node) => {
        const icon = node
          .closest(".bx--list-box")
          ?.querySelector(".bx--list-box__menu-icon");
        if (!icon) throw new Error("no chevron");
        return {
          duration: getComputedStyle(icon).transitionDuration,
          running: icon.getAnimations().length,
        };
      });

    await trigger.click();
    expect(await chevron()).toEqual({ duration: "0s", running: 0 });
    await trigger.press("Escape");
    expect(await chevron()).toEqual({ duration: "0s", running: 0 });
  });
});
