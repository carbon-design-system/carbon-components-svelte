import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("search in ComboBox and MultiSelect", () => {
  test("a similar name shows below a line that says so", async ({ page }) => {
    await page.goto("/list-search.html");
    const input = page.getByRole("combobox", { name: "Regions" });
    await input.click();
    await page.keyboard.type("frnakfurt");

    const group = page.getByRole("group", {
      name: /^No match for "frnakfurt"/,
    });
    await expect(group.getByRole("option")).toHaveText("Frankfurt");
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a virtual list with recent items scrolls to the highlight", async ({
    page,
  }) => {
    await page.goto("/list-search.html");
    const input = page.getByRole("combobox", { name: "Server" });
    await input.click();
    await expect(page.getByRole("group", { name: "Recent" })).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("ArrowUp");
    await expect(
      page.getByRole("option", { name: "old-db-test-0199" }),
    ).toBeInViewport({
      ratio: 1,
    });

    await page.keyboard.type("test db");
    const first = page.getByRole("option").first();
    await expect(first).toHaveText("old-db-test-0003");
    await expect(first).toBeInViewport({ ratio: 1 });
    await expect(first.locator("strong")).toHaveText(["db", "test"]);
    await expect(first.locator("strong").first()).toHaveCSS(
      "font-weight",
      "600",
    );
  });
});
