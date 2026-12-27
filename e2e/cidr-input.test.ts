import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/** An address as the messages write it, in a left-to-right isolate. */
const isolate = (text: string) =>
  `${String.fromCodePoint(0x2066)}${text}${String.fromCodePoint(0x2069)}`;

test.describe("CidrInput", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/cidr-input.html");
    await expect(page.getByTestId("cidr-default")).toBeVisible();
  });

  test("checks a block when the person leaves the field, and clears a fixed one as they type", async ({
    page,
  }) => {
    const scope = page.getByTestId("cidr-default");
    const input = scope.getByRole("textbox", { name: "Subnet" });
    const error = scope.locator(".bx--form-requirement");
    const valid = page.getByTestId("cidr-default-valid");

    await input.pressSequentially("10.0.0.5/24");
    await expect(valid).toHaveText("false");
    await expect(input).not.toHaveAttribute("aria-invalid");
    await expect(error).toHaveCount(0);

    await page.keyboard.press("Tab");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(error).toHaveText(
      `Host bits are set. Did you mean ${isolate("10.0.0.0/24")}?`,
    );
    await expect(input).toHaveAccessibleErrorMessage(/Did you mean/);

    await input.fill("10.0.1.0/24");
    await expect(error).toHaveCount(0);
    await expect(valid).toHaveText("true");
    await expect(scope.locator(".bx--form__helper-text")).toHaveText(
      /10\.0\.1\.0.*10\.0\.1\.255.*256 addresses/,
    );

    await page.keyboard.press("Tab");
    await expect(page.getByTestId("cidr-default-change")).toHaveText(
      "true 10.0.1.0/24",
    );
  });

  test("blocks a submit while the block overlaps one in use", async ({
    page,
  }) => {
    const scope = page.getByTestId("cidr-form");
    const input = scope.getByRole("textbox", { name: "Subnet" });

    await input.fill("10.0.9.0/24");
    await input.press("Enter");

    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(scope.locator(".bx--form-requirement")).toHaveText(
      `Overlaps Staging (${isolate("10.0.8.0/21")}). Enter a block outside it.`,
    );
    await expect(input).toBeFocused();
    await expect(page.getByTestId("cidr-form-submitted")).toHaveText("false");

    await input.fill("10.0.1.0/24");
    await input.press("Enter");
    await expect(page.getByTestId("cidr-form-submitted")).toHaveText("true");
  });

  test("lines up with the fields beside it when one shows an error", async ({
    page,
  }) => {
    for (const size of ["sm", "md", "xl"]) {
      const inputs = page.getByTestId(`cidr-row-${size}`).locator("input");
      await expect(inputs).toHaveCount(3);
      await parity(inputs).toHold("aligned", { edge: "top" });
      await parity(inputs).toHold("aligned", { edge: "baseline" });
      const heights = await inputs.evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().height),
      );
      expect.soft(new Set(heights).size, size).toBe(1);
    }
  });
});
