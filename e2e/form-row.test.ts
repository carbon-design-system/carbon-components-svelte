import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(page: Page, testId: string, selector: string) {
  const box = await page
    .getByTestId(testId)
    .locator(selector)
    .first()
    .boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return box;
}

const middle = (box: Box) => box.y + box.height / 2;
const bottom = (box: Box) => box.y + box.height;

test.describe("FormRow", () => {
  test("puts labels, fields and a checkbox on shared lines", async ({
    page,
  }) => {
    await page.goto("/form-row.html");
    const combo = await boxOf(page, "labels", ".bx--combo-box");
    const text = await boxOf(page, "labels", ".bx--text-input-wrapper input");
    expect(Math.abs(combo.y - text.y)).toBeLessThanOrEqual(0.5);

    const labels = await Promise.all(
      [".bx--list-box__wrapper > label", ".bx--text-input-wrapper label"].map(
        (selector) => boxOf(page, "labels", selector),
      ),
    );
    expect(labels[0].height).toBeGreaterThan(labels[1].height);
    expect(Math.abs(bottom(labels[0]) - bottom(labels[1]))).toBeLessThanOrEqual(
      0.5,
    );

    const host = await boxOf(page, "checks", "input.bx--text-input");
    const checkbox = await boxOf(page, "checks", ".bx--checkbox-label");
    expect(Math.abs(middle(host) - middle(checkbox))).toBeLessThanOrEqual(1);

    const select = await boxOf(page, "controls", "select");
    const toggle = await boxOf(page, "controls", ".bx--toggle__switch");
    const slider = await boxOf(page, "controls", ".bx--slider-container");
    expect(Math.abs(middle(select) - middle(toggle))).toBeLessThanOrEqual(0.5);
    expect(Math.abs(middle(select) - middle(slider))).toBeLessThanOrEqual(0.5);
  });

  test("an error moves nothing", async ({ page }) => {
    await page.goto("/form-row.html");
    // The click scrolls the page, so measure from the row above.
    const distance = async () => {
      const above = await boxOf(page, "labels", ".bx--text-input-wrapper");
      const below = await boxOf(page, "checks", ".bx--text-input-wrapper");
      return below.y - above.y;
    };
    const before = await distance();

    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByText("Enter six digits.")).toBeVisible();

    expect(await distance()).toBe(before);
  });

  test("puts each message under its field", async ({ page }) => {
    await page.goto("/form-row.html?messages");
    const fields = [
      [".bx--number input", "Enter 1 to 100"],
      ["select", "For reports"],
      [".bx--time-picker input", "Enter a time"],
    ];
    const row = await boxOf(page, "messages", ".bx--form-row__fields");
    for (const [selector, text] of fields) {
      const field = await boxOf(page, "messages", selector);
      const message = await page.getByText(text).boundingBox();
      expect(message?.x).toBe(field.x);
      expect(message?.y).toBeGreaterThanOrEqual(bottom(field));
      // A time field is as wide as a time.
      if (!selector.includes("time-picker"))
        expect(Math.abs(field.width - (row.width - 64) / 3)).toBeLessThan(1);
    }
  });

  test("gives each field a row in a narrow container", async ({ page }) => {
    await page.goto("/form-row.html?narrow");
    const host = await boxOf(page, "checks", "input.bx--text-input");
    const port = await boxOf(page, "checks", ".bx--number input");
    expect(port.x).toBe(host.x);
    expect(port.y).toBeGreaterThan(bottom(host));
  });

  test("opens a menu over the row below", async ({ page }) => {
    await page.goto("/form-row.html");
    await page.getByLabel(/^Person who approves/).click();
    const option = page.getByRole("option", { name: "Priya Raman" });
    await option.click();
    await expect(page.getByLabel(/^Person who approves/)).toHaveValue(
      "Priya Raman",
    );
  });

  test("has no violations", async ({ page }) => {
    await page.goto("/form-row.html?side");
    await parity(page).toHold("axe", { include: "#app" });
  });
});
