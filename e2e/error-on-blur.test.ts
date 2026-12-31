import { expect, test } from "./helpers/host";

const TYPED = {
  NumberInput: "1,2",
  NumberRangeInput: "100",
  CidrInput: "10.0",
  TimePicker: "abc",
  DatePicker: "soon",
  "DatePicker with maxDate": "12/21/2028",
  "DatePicker with readBack": "12/24/2026",
};

// A line that shows during the press would move the button away, and the
// browser fires no click then.
for (const [field, text] of Object.entries(TYPED)) {
  test(`a press on the button below ${field} clicks it`, async ({ page }) => {
    await page.goto("/error-on-blur.html");
    const form = page.getByTestId(field);
    const input = form.getByLabel(/^Field/).first();
    await input.click();
    await input.fill(text);
    await page.keyboard.press("Escape");

    const box = await form.getByRole("button", { name: "Save" }).boundingBox();
    if (!box) throw new Error("no box for Save");
    await page.mouse.move(box.x + 8, box.y + 4);
    await page.mouse.down();
    await expect(input).not.toBeFocused();
    await page.mouse.up();

    await expect(page.locator("output")).toHaveText("1");
    await expect(
      field === "DatePicker with readBack"
        ? form.getByText(/^Thursday/)
        : form.getByRole("alert"),
    ).toBeVisible();
  });
}
