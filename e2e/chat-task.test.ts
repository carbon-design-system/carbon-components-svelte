import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ChatTask", () => {
  test("opens upward, so the composer stays in place", async ({ page }) => {
    await page.goto("/chat-task.html");
    const chat = page.getByTestId("chat");
    const line = chat.getByRole("button", {
      name: "Restart the pods, one node at a time",
    });
    const composer = chat.getByRole("textbox", { name: "Message" });
    const before = await composer.boundingBox();
    await parity(page).toHold("axe", { include: "#app" });

    await line.focus();
    await page.keyboard.press("Enter");
    await expect(chat.getByRole("list", { name: "Task" })).toBeVisible();
    await expect(line).toBeFocused();
    expect(await composer.boundingBox()).toEqual(before);
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("Enter");
    await expect(chat.getByRole("list", { name: "Task" })).toHaveCount(0);
  });

  test("a narrow bar shows the icon of the action, with its text as the tooltip", async ({
    page,
  }) => {
    await page.goto("/chat-task.html");
    const pause = page.getByRole("button", { name: "Pause", exact: true });
    const tooltip = page.locator(".bx--tooltip-portal", { hasText: "Pause" });
    await pause.focus();
    expect((await pause.boundingBox())?.width).toBeGreaterThan(60);
    await expect(tooltip).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 700 });
    expect(await pause.boundingBox()).toMatchObject({ width: 32, height: 32 });
    await page
      .getByRole("button", { name: "Restart the pods" })
      .first()
      .focus();
    await page.keyboard.press("Tab");
    await expect(pause).toBeFocused();
    await expect(tooltip).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);

    await pause.hover();
    await expect(tooltip).toBeVisible();
  });

  test("a plan that is too long to show scrolls with the keyboard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 320 });
    await page.goto("/chat-task.html");
    const plan = page.getByRole("list", { name: "Task with its plan" });
    await expect(plan).toHaveAttribute("tabindex", "0");
    await plan.focus();
    await page.keyboard.press("End");
    await expect
      .poll(() => plan.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
  });

  test("steps out of view don't make the page higher", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 120 });
    await page.goto("/chat-task.html");
    // The last thing on the page, with most of its steps out of view.
    const plan = page.getByRole("list", { name: "Task with its plan" });
    await expect(plan).toHaveAttribute("tabindex", "0");
    const over = await page.evaluate(() => {
      const app = document.querySelector("#app") as HTMLElement;
      return (
        document.documentElement.scrollHeight -
        Math.ceil(app.getBoundingClientRect().bottom + window.scrollY)
      );
    });
    expect(over).toBe(0);
  });
});
