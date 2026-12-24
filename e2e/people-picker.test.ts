import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("PeoplePicker", () => {
  test("stays in a dialog: Escape closes the list and not the dialog", async ({
    page,
  }) => {
    await page.goto("/people-picker.html?only=share&modal");
    const dialog = page.getByRole("dialog");
    const input = dialog.getByRole("combobox", { name: "Share with" });
    await input.click();
    await input.pressSequentially("mei vogt");
    const option = page.getByRole("option", { name: /Mei Vogt/ });
    await option.click();
    await expect(
      dialog.getByRole("button", { name: "Share with 63" }),
    ).toBeVisible();

    await input.pressSequentially("mei");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(dialog).toBeVisible();
  });

  test("shows everybody and takes the focus after a press on +N", async ({
    page,
  }) => {
    await page.goto("/people-picker.html?only=states");
    await page.getByRole("button", { name: "Show 7 more" }).click();
    await expect(page.getByRole("combobox", { name: "Many" })).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Remove Ana Meyer" }),
    ).toBeVisible();
  });

  test("keeps a tag's height in a read-only field", async ({ page }) => {
    await page.goto("/people-picker.html?only=states");
    const heights = await page.evaluate(() =>
      ["Invalid", "Read-only"].map((label) => {
        const field = [...document.querySelectorAll(".bx--people-picker")].find(
          (node) => node.querySelector("label")?.textContent === label,
        );
        return field?.querySelector(".bx--tag")?.getBoundingClientRect().height;
      }),
    );
    expect(heights).toEqual([24, 24]);
  });

  test("points the arrow keys to the tags in right-to-left", async ({
    page,
  }) => {
    await page.goto("/people-picker.html?only=share&dir=rtl");
    await page.getByRole("combobox", { name: "People and groups" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("button", { name: "Remove Elena Vogt" }),
    ).toBeFocused();
  });

  test("has no violations with the list and the unresolved entries", async ({
    page,
  }) => {
    await page.goto("/people-picker.html?only=share");
    const input = page.getByRole("combobox", { name: "People and groups" });
    await input.focus();
    await page.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text", "aiko.hadad@ibm.com, Bob Nobody");
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData,
        }),
      );
    });
    await expect(
      page.getByText("Did you mean aiko.haddad@ibm.com?"),
    ).toBeVisible();
    await input.pressSequentially("bil");
    await expect(page.getByText("Has access already")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
    await parity(page).toHold("axe", { include: "[role='listbox']" });
  });
});
