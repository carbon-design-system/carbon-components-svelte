import { expect, test } from "./helpers/host";

// Carbon breakpoints: sm=320, md=672, lg=1056, xlg=1312, max=1584
// Ranges used by breakpointObserver:
//   sm:  max-width: 671.98px     → viewport < 672
//   md:  min-width: 672px, max-width: 1055.98px
//   lg:  min-width: 1056px, max-width: 1311.98px
//   xlg: min-width: 1312px, max-width: 1583.98px
//   max: min-width: 1584px

test.describe("Breakpoint", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/breakpoint.html");
  });

  test("reports the size of each viewport width", async ({ page }) => {
    for (const [width, size] of [
      [400, "sm"],
      [1600, "max"],
      [800, "md"],
      [1100, "lg"],
      [1400, "xlg"],
    ] as const) {
      await page.setViewportSize({ width, height: 720 });
      await expect(page.getByTestId("current-size")).toHaveText(size);
      await expect(page.getByTestId(`is-${size}`)).toHaveText("true");
    }
  });
});
