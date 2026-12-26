import { expect, test } from "./helpers/host";

test.describe("NumberInput", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/number-input.html");
  });

  test("renders with label", async ({ page }) => {
    await expect(page.getByLabel("Quantity")).toBeVisible();
  });

  test("can be located by getByLabel when labelText is set", async ({
    page,
  }) => {
    const input = page.getByLabel("Quantity");
    await expect(input).toBeVisible();
    await expect(input).toHaveValue("10");
    await input.fill("25");
    await expect(input).toHaveValue("25");
  });

  test("can be located and interacted with by data-testid", async ({
    page,
  }) => {
    const input = page.getByTestId("number-input-quantity");
    await expect(input).toBeVisible();
    await input.fill("50");
    await expect(input).toHaveValue("50");
  });

  test("increment button increases value", async ({ page }) => {
    const input = page.getByTestId("number-input-quantity");
    await input.fill("5");
    await page.getByLabel("Increment number").first().click();
    await expect(input).toHaveValue("6");
  });

  test("decrement button decreases value", async ({ page }) => {
    const input = page.getByTestId("number-input-quantity");
    await input.fill("5");
    await page.getByLabel("Decrement number").first().click();
    await expect(input).toHaveValue("4");
  });

  test("a held stepper repeats until release and stops at max", async ({
    page,
  }) => {
    const input = page.getByTestId("number-input-quantity");
    await input.fill("5");
    await page.getByLabel("Increment number").first().hover();
    await page.mouse.down();
    await expect
      .poll(async () => Number(await input.inputValue()))
      .toBeGreaterThan(7);
    await page.mouse.up();
    const released = await input.inputValue();
    await page.waitForTimeout(300);
    await expect(input).toHaveValue(released);

    await input.fill("97");
    await page.getByLabel("Increment number").first().hover();
    await page.mouse.down();
    await expect(input).toHaveValue("100");
    await page.waitForTimeout(300);
    await page.mouse.up();
    await expect(input).toHaveValue("100");
  });

  test.describe("locale + formatting", () => {
    test("displays initial value with locale formatting (de-DE)", async ({
      page,
    }) => {
      const input = page.getByLabel("Amount (DE)");
      await expect(input).toBeVisible();
      // German locale: period for thousands, comma for decimal
      await expect(input).toHaveValue("1.234,5");
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "1234.5",
      );
    });

    test("formats value on blur after typing decimal with comma", async ({
      page,
    }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("3,14");
      await input.blur();
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "3.14",
      );
      await expect(input).toHaveValue("3,14");
    });

    test("stepper updates value with locale-formatted display", async ({
      page,
    }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("1000");
      await input.blur();
      await section.getByLabel("Increment number").click();
      // Fixture uses step=0.1, so 1000 + 0.1 = 1000.1
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "1000.1",
      );
      await expect(input).toHaveValue("1.000,1");
    });
  });

  test.describe("allowDecimal (text mode via locale)", () => {
    test("preserves decimal input and value on blur", async ({ page }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("1,50");
      await input.blur();
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "1.5",
      );
    });

    test("normalizes invalid input to last valid value on blur", async ({
      page,
    }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("1,5.");
      await input.blur();
      await expect(input).toHaveValue("1,5");
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "1.5",
      );
    });

    test("increment/decrement with decimal step", async ({ page }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("0");
      await input.blur();
      await section.getByLabel("Increment number").click();
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "0.1",
      );
      await section.getByLabel("Decrement number").click();
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "0",
      );
    });
  });

  test.describe("keyboard in text mode", () => {
    test("ArrowUp increases value when focused", async ({ page }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("5");
      await input.focus();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "5.1",
      );
    });

    test("ArrowDown decreases value when focused", async ({ page }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("5");
      await input.focus();
      await page.keyboard.press("ArrowDown");
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "4.9",
      );
    });
  });

  test.describe("min/max validation", () => {
    test("shows invalid state when typed value exceeds max after blur", async ({
      page,
    }) => {
      const input = page.getByTestId("number-input-quantity");
      await input.fill("150");
      await input.blur();
      await expect(input).toHaveAttribute("aria-invalid", "true");
    });
  });

  test.describe("paste", () => {
    test("parses locale-formatted number with thousands on blur", async ({
      page,
    }) => {
      const section = page.getByTestId("number-input-formatting");
      const input = section.getByRole("textbox");
      await input.clear();
      await input.fill("1.000,5");
      await input.blur();
      await expect(page.getByTestId("number-input-locale-value")).toHaveText(
        "1000.5",
      );
    });
  });

  test.describe("disableWheel", () => {
    test("wheel does not change value when disableWheel is true", async ({
      page,
    }) => {
      const input = page.getByTestId("number-input-no-wheel");
      await expect(input).toBeVisible();
      await expect(input).toHaveValue("5");
      await input.click();
      await page.mouse.wheel(0, 100);
      await expect(input).toHaveValue("5");
    });
  });

  test.describe("narrow columns", () => {
    test("fits a column narrower than 150px", async ({ page }) => {
      const seats = page.getByTestId("number-input-narrow").getByLabel("Seats");
      expect((await seats.boundingBox())?.width).toBe(112);
    });

    test("shows the whole value beside the steppers", async ({ page }) => {
      const budget = page
        .getByTestId("number-input-narrow")
        .getByLabel("Budget");
      // An input's scrollWidth doesn't grow with clipped text, so measure
      // the value against the room inside its padding.
      const fits = await budget.evaluate(async (node: HTMLInputElement) => {
        await document.fonts.ready;
        const style = getComputedStyle(node);
        const context = document.createElement("canvas").getContext("2d");
        if (!context) return false;
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const spacing = Number.parseFloat(style.letterSpacing) || 0;
        const text =
          context.measureText(node.value).width + spacing * node.value.length;
        const room =
          node.clientWidth -
          Number.parseFloat(style.paddingLeft) -
          Number.parseFloat(style.paddingRight);
        return text <= room;
      });
      expect(fits).toBe(true);
    });
  });

  // The last stepper draws the end of the field's 2px error outline.
  test("keeps the error outline even at 200% text", async ({ page }) => {
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const input = page.getByTestId("number-input-quantity");
    await input.fill("200");
    await input.blur();
    await expect(input).toHaveAttribute("data-invalid", "true");
    const edge = await input.evaluate((node) => {
      const button = node.parentElement?.querySelector(".up-icon");
      if (!button) throw new Error("no increment button");
      const { width, top, bottom } = getComputedStyle(button, "::after");
      return {
        outline: getComputedStyle(node).outlineWidth,
        width,
        top,
        bottom,
      };
    });
    expect(edge).toEqual({
      outline: "2px",
      width: "2px",
      top: "2px",
      bottom: "2px",
    });
  });

  test("scrubbable label changes the value by dragging", async ({ page }) => {
    const label = page.getByText("Opacity (%)", { exact: true });
    await expect(label).toHaveCSS("cursor", "ew-resize");
    const box = await label.boundingBox();
    if (!box) throw new Error("missing label box");
    const y = box.y + box.height / 2;

    await page.mouse.move(box.x + 10, y);
    await page.mouse.down();
    // 40px right is 10 steps, even past the label's own bounds.
    await page.mouse.move(box.x + 50, y + 60, { steps: 5 });
    await page.mouse.up();
    await expect(page.getByTestId("number-input-scrub-value")).toHaveText("50");

    // A click without travel still focuses the input through the label.
    await label.click();
    await expect(page.getByLabel("Opacity (%)")).toBeFocused();
    await expect(page.getByTestId("number-input-scrub-value")).toHaveText("50");
  });

  test("frames an invalid field with a locale as one without", async ({
    page,
  }) => {
    await page.goto("/number-input.html?invalid");
    const outline = (name: string) =>
      page.getByLabel(name).evaluate((node) => {
        const { outlineWidth, outlineStyle, outlineColor } =
          getComputedStyle(node);
        return `${outlineWidth} ${outlineStyle} ${outlineColor}`;
      });
    expect(await outline("Seats left")).toContain("2px solid");
    expect(await outline("Warn at, %")).toBe(await outline("Seats left"));
  });
});
