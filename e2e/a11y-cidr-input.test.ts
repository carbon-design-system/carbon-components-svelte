import { expect, test } from "./helpers/host";
import { setDirection, setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

test.describe("CidrInput a11y", () => {
  test("has no detectable accessibility violations in each theme and direction", async ({
    page,
  }) => {
    await page.goto("/cidr-input.html");
    // The fixture renders every state on load: a range, host bits, outside,
    // overlap, a format error, warn, disabled, read-only, fluid and layers.
    // Show an error the person caused too.
    const input = page
      .getByTestId("cidr-default")
      .getByRole("textbox", { name: "Subnet" });
    await input.fill("10.0.0.5/24");
    await page.keyboard.press("Tab");
    await expect(input).toHaveAttribute("aria-invalid", "true");

    for (const theme of ["white", "g100"] as const) {
      for (const dir of ["ltr", "rtl"] as const) {
        await setTheme(page, theme);
        await setDirection(page, dir);

        // Disabled text is exempt from contrast (WCAG 1.4.3), and axe can't
        // tell that a disabled field's helper text is disabled.
        await parity(page).toHold("axe", {
          include: "#app",
          exclude: "[data-testid=cidr-disabled] .bx--form__helper-text",
        });
      }
    }
  });
});
