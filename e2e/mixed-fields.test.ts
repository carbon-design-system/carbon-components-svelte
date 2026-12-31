import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const events = (page: Page) => page.getByTestId("events");

test.describe("Mixed fields", () => {
  test("takes the number that the first object has @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html");
    const field = page.getByLabel("Limit");
    await expect(field).toHaveValue("");
    await field.click();
    await page.keyboard.type("5");
    await page.keyboard.press("Tab");
    await expect(events(page)).toHaveText("change 5");
    await expect(field).toHaveValue("5");
  });

  test("takes the text that the first object has @webkit", async ({ page }) => {
    await page.goto("/mixed-fields.html");
    const field = page.getByLabel("Title");
    await field.click();
    await page.keyboard.type("Checkout");
    await page.keyboard.press("Tab");
    await expect(events(page)).toHaveText("change Checkout");
    await expect(field).toHaveValue("Checkout");
  });

  test("reports the same text twice when it stays mixed @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html?ignored");
    const field = page.getByLabel("Limit");
    await field.click();
    await page.keyboard.type("7");
    await field.blur();
    await expect(field).toHaveValue("");
    await field.click();
    await page.keyboard.type("7");
    await field.blur();
    await expect(events(page)).toHaveText("change 7, change 7");
  });

  test("clears text that isn't a number on leaving @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html");
    const field = page.getByLabel("Limit");
    await field.click();
    await page.keyboard.type("-");
    await page.keyboard.press("Tab");
    expect(
      await field.evaluate(
        (input) => (input as HTMLInputElement).validity.badInput,
      ),
    ).toBe(false);
  });

  test("adjusts each object by keys and the wheel @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html");
    const field = page.getByLabel("Limit");
    await field.click();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("PageUp");
    await page.mouse.wheel(0, 100);
    await expect(events(page)).toHaveText(
      "adjust 1 true, adjust 10 true, adjust -1 true",
    );
    await expect(field).toHaveValue("");
  });

  test("a drag stays `adjust` after the values become equal @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html");
    const label = await page.getByText("Limit", { exact: true }).boundingBox();
    if (!label) throw new Error("no label");
    const x = label.x + label.width / 2;
    const y = label.y + label.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 40, y);
    await expect(page.getByLabel("Limit")).toHaveValue("0");
    await page.mouse.move(x - 32, y);
    await page.mouse.up();
    await expect(events(page)).toHaveText(
      "adjust -10 false, adjust 2 false, adjust 0 true",
    );
    await expect(page.getByLabel("Limit")).toHaveValue("2");
  });

  test("takes the option that the first object has @webkit", async ({
    page,
  }) => {
    await page.goto("/mixed-fields.html");
    const field = page.getByLabel("Since");
    await field.selectOption("6");
    await expect(events(page)).toHaveText("update 6");
    await expect(field).toHaveValue("6");
  });

  test("passes axe in every state", async ({ page }) => {
    await page.goto("/mixed-fields.html?states");
    await parity(page).toHold("axe", { include: "#app" });
  });
});
