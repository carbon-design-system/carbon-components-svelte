import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const fields = [
  { name: "Dropdown", label: /Project/ },
  { name: "ComboBox", label: "Search a project" },
  { name: "MultiSelect", label: "Projects" },
];

test.describe("options with a second line", () => {
  for (const [index, { name }] of fields.entries()) {
    test(`${name}: every option is 56px tall, and the reason can be read`, async ({
      page,
    }) => {
      await page.goto("/list-box-two-line.html");
      await page.getByRole("combobox").nth(index).click();

      const options = page.getByRole("option");
      await expect(options).toHaveCount(4);
      const heights = await options.evaluateAll((all) =>
        all.map((option) => option.getBoundingClientRect().height),
      );
      expect(heights).toEqual([56, 56, 56, 56]);

      const reason = page.getByRole("option", {
        name: "Archive 2024 It is read-only since January",
      });
      await expect(reason.locator("svg").last()).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  for (const query of ["long", "long&portal"]) {
    test(`a windowed menu keeps the highlight in view with ${query}`, async ({
      page,
    }) => {
      await page.goto(`/list-box-two-line.html?${query}`);
      await page.getByRole("combobox").first().click();
      await page.keyboard.press("End");
      await expect(
        page.getByRole("option", { name: "Project 199 199 clusters" }),
      ).toBeInViewport({ ratio: 1 });
    });
  }
});
