import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Mentions in a composer", () => {
  test("the menu stands above the whole composer and takes its keys", async ({
    page,
  }) => {
    await page.goto("/mentions-composer.html");
    const field = page.getByRole("textbox", { name: "Message" });
    await field.click();
    await page.keyboard.type("/");
    const menu = page.getByRole("listbox", { name: "Commands" });
    await expect(menu).toBeVisible();
    await parity(page).toHold("axe", {
      include: ["#app", "[data-floating-portal]"],
    });

    const menuBox = await menu.boundingBox();
    const composerBox = await page.locator(".bx--prompt-input").boundingBox();
    expect(menuBox?.x).toBe(composerBox?.x);
    expect(menuBox?.width).toBe(composerBox?.width);
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(
      composerBox?.y ?? 0,
    );

    // Enter chooses while the menu is open, and sends once it is closed.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(field).toHaveValue("/explain ");
    await expect(menu).toHaveCount(0);
    await page.keyboard.type("@11");
    await expect(page.getByRole("listbox", { name: "Nodes" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(field).toHaveValue("/explain @worker-fra-11 ");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("sent")).toHaveText(
      "/explain @worker-fra-11",
    );
  });
});
