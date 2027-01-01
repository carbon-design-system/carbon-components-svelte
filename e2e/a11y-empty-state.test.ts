import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("EmptyState a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/empty-state.html");

    // Large, linked-subtitle and small empty states, each titled by an h3,
    // and each kind at both sizes, with the error's Retry button.
    await expect(
      page.getByRole("heading", {
        level: 3,
        name: "Create your first project",
      }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(2);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("renders a no-results state inside a live region that was already there", async ({
    page,
  }) => {
    await page.goto("/empty-state.html");
    const status = page.getByTestId("status");
    await expect(status).toBeEmpty();

    await page
      .getByRole("searchbox", { name: "Search reports" })
      .fill("invoces");
    await expect(
      status.getByRole("heading", { name: "No results for “invoces”" }),
    ).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });

    await status.getByRole("button", { name: "Clear search" }).click();
    await expect(status).toBeEmpty();
    await expect(page.getByRole("listitem")).toHaveCount(2);
  });

  // A real click lets Svelte update between two listeners, which one from
  // a unit test doesn't.
  test("moves focus to the region when Retry removes its button", async ({
    page,
  }) => {
    await page.goto("/empty-state.html");
    await page.getByRole("button", { name: "Load usage again" }).click();

    await expect(page.getByRole("region", { name: "Usage" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Usage by service" }),
    ).toBeFocused();
  });
});
