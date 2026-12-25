import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("createForm", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/create-form.html");
  });

  test("shows an error on leaving a field with a value, not an empty one", async ({
    page,
  }) => {
    const name = page.getByLabel("Name");
    await name.focus();
    await page.keyboard.press("Tab");
    await expect(name).not.toHaveAttribute("aria-invalid", "true");

    await name.fill("Orders");
    await expect(name).not.toHaveAttribute("aria-invalid", "true");
    await page.keyboard.press("Tab");
    await expect(
      page.getByText("Use lowercase letters and hyphens."),
    ).toBeVisible();
    // The summary waits for the submit.
    await expect(page.getByRole("heading", { name: /Fix/ })).toHaveCount(0);

    await name.fill("orders-eu");
    await expect(name).not.toHaveAttribute("aria-invalid", "true");
  });

  test("moves to the summary for two errors, and to the field for one", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Save" }).click();
    const summary = page.getByRole("group", { name: "Fix 2 errors" });
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([
      "Enter a name.",
      "Accept the terms.",
    ]);
    await parity(page).toHold("axe", { include: "#app" });

    await page.getByText("I accept the terms").click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByLabel("Name")).toBeFocused();
  });

  test("the error of the field a press leaves doesn't move the button away", async ({
    page,
  }) => {
    await page.getByText("I accept the terms").click();
    await page.getByLabel("Name").fill("Orders");
    // Near the top edge, where a new line above the button makes it miss.
    const save = page.getByRole("button", { name: "Save" });
    await save.scrollIntoViewIfNeeded();
    const box = await save.boundingBox();
    if (!box) throw new Error("no Save button");
    await page.mouse.move(box.x + 20, box.y + 4);
    await page.mouse.down();
    await page.waitForTimeout(50);
    await page.mouse.up();
    // Only a submit moves the focus back.
    await expect(page.getByLabel("Name")).toBeFocused();
  });

  test("sends, and Discard goes back to what was sent", async ({ page }) => {
    const state = page.getByTestId("state");
    const name = page.getByLabel("Name");
    await name.fill("orders-eu");
    await page.getByText("I accept the terms").click();
    await expect(state).toHaveText("idle: name, terms");
    await page.keyboard.press("Tab");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(state).toHaveText("sent:");

    await name.fill("other");
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(name).toHaveValue("orders-eu");
    await expect(state).toHaveText("idle:");
  });
});
