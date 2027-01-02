import { fireEvent, render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { tick } from "svelte";
import {
  STEPPER_REPEAT_DELAY_MS,
  STEPPER_REPEAT_INTERVAL_MS,
} from "../../src/constants/timing.js";
import { clickToFocus } from "../utils/click-to-focus";
import { getBoundText } from "../utils/get-bound-text";
import { user } from "../utils/user";
import NumberInput from "./NumberInput.test.svelte";
import NumberInputCustom from "./NumberInputCustom.test.svelte";

const stepper = (name: "Increment" | "Decrement") =>
  screen.getByRole("button", { name: `${name} number` });

describe("NumberInput", () => {
  it("keeps the selected value through the click's mouseup in text mode", async () => {
    render(NumberInput, {
      props: { selectTextOnFocus: true, value: 4.2, allowDecimal: true },
    });

    const mouseup = await clickToFocus(screen.getByRole("textbox"));
    expect(mouseup.defaultPrevented).toBe(true);
  });

  it("should handle step value", () => {
    render(NumberInput, { props: { step: 0.1 } });

    expect(screen.getByRole("spinbutton")).toHaveAttribute("step", "0.1");
  });

  it("should handle min and max values", () => {
    render(NumberInput, { props: { min: 4, max: 20 } });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("min", "4");
    expect(input).toHaveAttribute("max", "20");
  });

  it("should handle disabled state", () => {
    render(NumberInput, {
      props: { disabled: true },
    });

    const input = screen.getByRole("spinbutton");
    expect(input).toBeDisabled();
    expect(screen.getByText("Clusters")).toHaveClass("bx--label--disabled");
  });

  it("should handle invalid state", () => {
    render(NumberInput, {
      props: { invalid: true, invalidText: "Invalid input" },
    });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Invalid input")).toBeInTheDocument();

    expect(input.closest(".bx--number")).toHaveAttribute(
      "data-invalid",
      "true",
    );
  });

  it("should handle warning state", () => {
    render(NumberInput, {
      props: { warn: true, warnText: "Warning message" },
    });

    const input = screen.getByRole("spinbutton");
    expect(input.closest(".bx--number__input-wrapper")).toHaveClass(
      "bx--number__input-wrapper--warning",
    );
    expect(screen.getByText("Warning message")).toBeInTheDocument();
  });

  describe("fluid variant", () => {
    it.each([
      { props: {}, neutral: true },
      { props: { invalid: true, invalidText: "Invalid" }, neutral: false },
      { props: { warn: true, warnText: "Warning" }, neutral: false },
    ])(
      "sets the neutral class on .bx--number only when neither invalid nor warn is showing (%o)",
      ({ props, neutral }) => {
        render(NumberInput, { fluid: true, ...props });

        const numberEl = document.querySelector(".bx--number");
        if (neutral) {
          expect(numberEl).toHaveClass("bx--number--neutral");
        } else {
          expect(numberEl).not.toHaveClass("bx--number--neutral");
        }
      },
    );

    it("renders the fluid variant with hidden steppers", () => {
      render(NumberInput, { fluid: true, hideSteppers: true });

      const input = screen.getByLabelText("Clusters");
      expect(input.closest(".bx--number")).toHaveClass(
        "bx--number--nosteppers",
      );
      expect(input.closest(".bx--form-item")).toHaveClass(
        "bx--number-input--fluid",
      );
    });

    it("toggles the fluid focus modifier on input focus and blur", async () => {
      render(NumberInput, { fluid: true, invalid: true, invalidText: "Error" });

      const input = screen.getByLabelText("Clusters");
      const formItem = input.closest(".bx--form-item");

      expect(formItem).not.toHaveClass("bx--number-input--fluid--focus");

      await user.click(input);
      expect(formItem).toHaveClass("bx--number-input--fluid--focus");

      await user.tab();
      expect(formItem).not.toHaveClass("bx--number-input--fluid--focus");
    });
  });

  it("should handle readonly state", () => {
    render(NumberInput, { props: { readonly: true, value: 5 } });

    // NVDA announces a read-only number input as editable.
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("readonly");
    expect(input).toHaveAttribute("aria-readonly", "true");
    expect(input).toHaveValue("5");
  });

  it("keeps the same input when readonly toggles", async () => {
    const { rerender } = render(NumberInput, { props: { value: 5 } });
    const input = screen.getByRole("spinbutton");

    await rerender({ readonly: true, value: 5 });
    expect(screen.getByRole("textbox")).toBe(input);
    expect(input).toHaveValue("5");

    await rerender({ readonly: false, value: 5 });
    expect(screen.getByRole("spinbutton")).toBe(input);
    expect(input).toHaveValue(5);
  });

  it("should not change value via arrow keys when readonly in text mode", async () => {
    render(NumberInput, {
      props: { readonly: true, allowDecimal: true, value: 50 },
    });

    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("50");

    input.focus();
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveValue("50");

    await user.keyboard("{ArrowDown}");
    expect(input).toHaveValue("50");
  });

  it("should step by 10x step on PageUp and PageDown", async () => {
    render(NumberInput, { props: { value: 0, step: 1 } });

    const input = screen.getByRole("spinbutton");
    input.focus();

    await user.keyboard("{PageUp}");
    expect(getBoundText()).toBe("10");

    await user.keyboard("{PageDown}");
    expect(getBoundText()).toBe("0");
  });

  it("should step by 10x step on PageUp and PageDown in allowDecimal mode", async () => {
    render(NumberInput, { props: { allowDecimal: true, step: 0.1, value: 0 } });

    const input = screen.getByRole("textbox");
    input.focus();

    await user.keyboard("{PageUp}");
    expect(getBoundText()).toBe("1");

    await user.keyboard("{PageDown}");
    expect(getBoundText()).toBe("0");
  });

  it("should step and format the value with ArrowUp and ArrowDown in text mode", async () => {
    render(NumberInput, { props: { locale: "de-DE", value: 1000 } });

    const input = screen.getByRole("textbox");
    input.focus();

    await user.keyboard("{ArrowUp}");
    expect(input).toHaveValue("1.001");
    expect(getBoundText()).toBe("1001");

    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(input).toHaveValue("999");
    expect(getBoundText()).toBe("999");
  });

  it.each([
    ["increment at max", "Increment number", 10, "10"],
    ["decrement at min", "Decrement number", 0, "0"],
  ])(
    "should keep the value when stepping with %s in text mode",
    async (_, name, value, expected) => {
      render(NumberInput, {
        props: { allowDecimal: true, min: 0, max: 10, value },
      });

      await user.click(screen.getByRole("button", { name }));

      expect(getBoundText()).toBe(expected);
      expect(screen.getByRole("textbox")).toHaveValue(expected);
    },
  );

  it("should clamp PageUp/PageDown values to min and max", async () => {
    render(NumberInput, { props: { value: 95, step: 1, min: 0, max: 100 } });

    const input = screen.getByRole("spinbutton");
    input.focus();
    await user.keyboard("{PageUp}");

    expect(getBoundText()).toBe("100");
  });

  it("should not change value via PageUp/PageDown when readonly", async () => {
    render(NumberInput, { props: { readonly: true, value: 50 } });

    const input = screen.getByRole("textbox");
    input.focus();
    await user.keyboard("{PageUp}");
    expect(getBoundText()).toBe("50");

    await user.keyboard("{PageDown}");
    expect(getBoundText()).toBe("50");
  });

  it("should not change value via PageUp/PageDown when disabled", async () => {
    render(NumberInput, { props: { disabled: true, value: 50 } });

    const input = screen.getByRole("spinbutton");
    await fireEvent.keyDown(input, { key: "PageUp" });
    expect(getBoundText()).toBe("50");
  });

  it("prevents PageUp/PageDown default actions (page scroll)", () => {
    render(NumberInput);

    const input = screen.getByRole("spinbutton");

    for (const key of ["PageUp", "PageDown"]) {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it("should handle hidden steppers", () => {
    render(NumberInput, { props: { hideSteppers: true } });

    expect(
      screen.queryByRole("button", { name: "Increment number" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Decrement number" }),
    ).not.toBeInTheDocument();
  });

  it("should handle custom slots", () => {
    render(NumberInputCustom);

    expect(screen.getByRole("spinbutton")).toHaveAccessibleName(
      "Custom Label Text",
    );
  });

  it("should show invalid state when value exceeds max via typing", async () => {
    render(NumberInput, { props: { min: 4, max: 20 } });

    const input = screen.getByRole("spinbutton");
    await user.type(input, "25");
    expect(getBoundText()).toBe("25");
    expect(screen.getByRole("spinbutton")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("should dispatch keydown event", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { onkeydown: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.type(input, "{Enter}");

    expect(mockHandler).toHaveBeenCalled();
  });

  it("should dispatch keyup event", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { onkeyup: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.type(input, "5");

    expect(mockHandler).toHaveBeenCalled();
  });

  it("should dispatch focus event", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { onfocus: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.click(input);

    expect(mockHandler).toHaveBeenCalled();
  });

  it("should dispatch blur event with value", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { value: 5, onblur: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.tab();

    expect(mockHandler).toHaveBeenCalled();
    expect(mockHandler.mock.calls[0][0].detail.value).toBe(5);
    expect(mockHandler.mock.calls[0][0].detail.event).toBeInstanceOf(
      FocusEvent,
    );
  });

  it("should support custom translateWithId function", () => {
    const props = {
      translateWithId: (id: string) => {
        if (id === "increment") return "Custom Increment";
        if (id === "decrement") return "Custom Decrement";
        return id;
      },
    } satisfies ComponentProps<NumberInput>;

    render(NumberInput, { props });

    expect(
      screen.getByRole("button", { name: "Custom Increment" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Custom Decrement" }),
    ).toBeInTheDocument();
  });

  it("should not describe the input with hidden helper text while invalid", () => {
    render(NumberInput, {
      props: {
        id: "test-input",
        invalid: true,
        invalidText: "",
        helperText: "Helper",
      },
    });

    expect(screen.queryByText("Helper")).not.toBeInTheDocument();
    expect(screen.getByRole("spinbutton")).not.toHaveAttribute(
      "aria-describedby",
    );
  });

  it("should not set aria-describedby when no error, warn, or helperText", () => {
    render(NumberInput, {
      props: { id: "test-input" },
    });

    const input = screen.getByRole("spinbutton");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("should set aria-label when no label is provided", () => {
    render(NumberInput, {
      props: { labelText: "" },
    });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute(
      "aria-label",
      "Numeric input field with increment and decrement buttons",
    );
  });

  it("should not set aria-label when label is provided", () => {
    render(NumberInput);

    const input = screen.getByRole("spinbutton");
    expect(input).not.toHaveAttribute("aria-label");
  });

  it("should default inputmode to decimal on type=number input", () => {
    render(NumberInput);

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("inputmode", "decimal");
  });

  it.each([false, true])(
    "renders disabled steppers instead of the readonly icon when readonly (fluid: %s)",
    (fluid) => {
      render(NumberInput, { fluid, readonly: true });

      const numberWrapper = screen
        .getByLabelText("Clusters")
        .closest(".bx--number");
      assert(numberWrapper);

      expect(
        numberWrapper.querySelector(".bx--text-input__readonly-icon"),
      ).not.toBeInTheDocument();
      const steppers = numberWrapper.querySelectorAll(
        ".bx--number__control-btn",
      );
      expect(steppers).toHaveLength(2);
      for (const button of steppers) {
        expect(button).toBeDisabled();
      }
    },
  );

  it("renders the readonly icon when readonly without steppers", () => {
    render(NumberInput, { readonly: true, hideSteppers: true });

    const numberWrapper = screen
      .getByLabelText("Clusters")
      .closest(".bx--number");
    // Icon is decorative (aria-hidden) so we check by class within the wrapper
    expect(
      numberWrapper?.querySelector(".bx--text-input__readonly-icon"),
    ).toBeInTheDocument();
  });

  it("should render warning icon when warn and not invalid", () => {
    render(NumberInput, {
      props: { warn: true, warnText: "Warning" },
    });

    const input = screen.getByLabelText("Clusters");
    const numberWrapper = input.closest(".bx--number");
    // Icon is decorative (aria-hidden) so we check by class within the wrapper
    expect(
      numberWrapper?.querySelector(".bx--number__invalid--warning"),
    ).toBeInTheDocument();
  });

  it("should not render warning icon when both invalid and warn", () => {
    render(NumberInput, {
      props: {
        invalid: true,
        invalidText: "Invalid",
        warn: true,
        warnText: "Warning",
      },
    });

    const input = screen.getByLabelText("Clusters");
    const numberWrapper = input.closest(".bx--number");
    expect(
      numberWrapper?.querySelector(".bx--number__invalid--warning"),
    ).not.toBeInTheDocument();
  });

  it("should not render icons when readonly", () => {
    render(NumberInput, {
      props: {
        readonly: true,
        invalid: true,
        invalidText: "Invalid",
      },
    });

    const input = screen.getByLabelText("Clusters");
    const numberWrapper = input.closest(".bx--number");
    expect(
      numberWrapper?.querySelector(".bx--number__invalid"),
    ).not.toBeInTheDocument();
  });

  it("should auto-invalidate when value exceeds max", () => {
    render(NumberInput, { props: { max: 10, value: 15 } });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.closest(".bx--number")).toHaveAttribute(
      "data-invalid",
      "true",
    );
  });

  it("should auto-invalidate when value is below min", () => {
    render(NumberInput, { props: { min: 5, value: 2 } });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.closest(".bx--number")).toHaveAttribute(
      "data-invalid",
      "true",
    );
  });

  it("should show invalid visual state when invalid prop is true but invalidText is empty", () => {
    const { container } = render(NumberInput, {
      props: { invalid: true, invalidText: "" },
    });

    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).not.toHaveAttribute("aria-errormessage");
    expect(input.closest(".bx--number")).toHaveAttribute(
      "data-invalid",
      "true",
    );
    expect(
      container.querySelector(".bx--form-requirement"),
    ).not.toBeInTheDocument();
  });

  it("should preserve decimal input with trailing zeros when allowDecimal is true", async () => {
    render(NumberInput, {
      props: { allowDecimal: true, step: 0.1, value: null },
    });

    const input = screen.getByRole("textbox");
    assert(input instanceof HTMLInputElement);

    await user.type(input, "1.0");
    expect(input.value).toBe("1.0");

    await user.clear(input);
    await user.type(input, "2.00");
    expect(input.value).toBe("2.00");

    await user.clear(input);
    await user.type(input, "3.");
    expect(input.value).toBe("3.");
  });

  it("should allow deleting all characters when allowDecimal is true", async () => {
    render(NumberInput, {
      props: { allowDecimal: true, allowEmpty: true, value: 1 },
    });

    const input = screen.getByRole("textbox");
    assert(input instanceof HTMLInputElement);
    expect(input.value).toBe("1");

    await user.clear(input);
    expect(input.value).toBe("");

    expect(getBoundText()).toBe("null");
  });

  it("should sync input when value prop changes programmatically in allowDecimal mode", async () => {
    const { rerender } = render(NumberInput, {
      props: { allowDecimal: true, allowEmpty: true, value: 5 },
    });

    const input = screen.getByRole("textbox");
    assert(input instanceof HTMLInputElement);
    expect(input.value).toBe("5");

    rerender({ allowDecimal: true, allowEmpty: true, value: 10 });
    await tick();
    expect(input.value).toBe("10");

    rerender({ allowDecimal: true, allowEmpty: true, value: null });
    await tick();
    expect(input.value).toBe("");

    rerender({ allowDecimal: true, allowEmpty: true, value: 2.5 });
    await tick();
    expect(input.value).toBe("2.5");
  });

  it("should use type=text with inputmode=decimal when allowDecimal is true", () => {
    render(NumberInput, { props: { allowDecimal: true } });

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("inputmode", "decimal");
  });

  it("keeps the decimals of min when stepping by a whole number", async () => {
    render(NumberInput, {
      props: { allowDecimal: true, min: 0.5, max: 2.5, value: 0.5 },
    });

    await user.click(stepper("Increment"));
    expect(getBoundText()).toBe("1.5");

    await user.click(stepper("Increment"));
    await user.click(stepper("Increment"));
    expect(getBoundText()).toBe("2.5");
  });

  it("should handle increment/decrement with allowDecimal mode", async () => {
    render(NumberInput, { props: { allowDecimal: true, step: 0.1, value: 0 } });

    await user.click(stepper("Increment"));
    expect(getBoundText()).toBe("0.1");

    await user.click(stepper("Decrement"));
    expect(getBoundText()).toBe("0");
  });

  it("should set tabindex -1 on stepper buttons", () => {
    render(NumberInput);

    expect(stepper("Increment")).toHaveAttribute("tabindex", "-1");
    expect(stepper("Decrement")).toHaveAttribute("tabindex", "-1");
  });

  it("should set type button on stepper buttons", () => {
    render(NumberInput);

    const buttons = screen.getAllByRole("button");
    for (const button of buttons) {
      expect(button).toHaveAttribute("type", "button");
    }
  });

  it("should disable stepper buttons when input is disabled", () => {
    render(NumberInput, { props: { disabled: true } });

    expect(stepper("Increment")).toBeDisabled();
    expect(stepper("Decrement")).toBeDisabled();
  });

  it("should have button titles matching labels", () => {
    render(NumberInput);

    expect(stepper("Increment")).toHaveAttribute("title", "Increment number");
    expect(stepper("Decrement")).toHaveAttribute("title", "Decrement number");
  });

  it("should dispatch change event on typing", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { onchange: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.type(input, "5");
    await user.tab();

    expect(mockHandler).toHaveBeenCalled();
    expect(mockHandler.mock.calls[0][0].detail).toBe(5);
  });

  it("should dispatch input event on typing", async () => {
    const mockHandler = vi.fn();
    render(NumberInput, { props: { oninput: mockHandler } });

    const input = screen.getByRole("spinbutton");
    await user.type(input, "7");

    expect(mockHandler).toHaveBeenCalled();
    expect(mockHandler.mock.calls[0][0].detail).toBe(7);
  });

  it("should dispatch both change and input events on stepper click", async () => {
    const changeHandler = vi.fn();
    const inputHandler = vi.fn();
    render(NumberInput, {
      props: { onchange: changeHandler, oninput: inputHandler },
    });

    await user.click(stepper("Increment"));

    expect(changeHandler).toHaveBeenCalled();
    expect(inputHandler).toHaveBeenCalled();
    expect(changeHandler.mock.calls[0][0].detail).toBe(1);
    expect(inputHandler.mock.calls[0][0].detail).toBe(1);
  });

  it("should dispatch events with null when clearing input", async () => {
    const inputHandler = vi.fn();
    render(NumberInput, {
      props: { value: 10, oninput: inputHandler },
    });

    const input = screen.getByRole("spinbutton");
    await user.clear(input);

    expect(inputHandler).toHaveBeenCalled();
    expect(inputHandler.mock.calls[0][0].detail).toBe(null);
  });

  it("should not show invalid state when value is null and allowEmpty is false without invalid prop", () => {
    // Per issue #1180, NumberInput should only show invalid state when invalid={true}
    render(NumberInput, { props: { value: null, allowEmpty: false } });

    const input = screen.getByRole("spinbutton");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input.closest(".bx--number")).not.toHaveAttribute("data-invalid");
  });

  it.each([
    ["allowDecimal", { allowDecimal: true }, "0", "0"],
    ["locale", { locale: "de-DE", min: 1000 }, "1.000", "1000"],
  ])(
    "should show the default value when allowEmpty is false and the input is cleared in text mode (%s)",
    async (_, extra, displayed, bound) => {
      render(NumberInput, { props: { allowEmpty: false, value: 5, ...extra } });

      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.tab();

      expect(input).toHaveValue(displayed);
      expect(getBoundText()).toBe(bound);
    },
  );

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/pull/2384
  it("should default to 0 when allowEmpty is false and input is cleared", async () => {
    render(NumberInput, { props: { allowEmpty: false, value: 5 } });

    const input = screen.getByRole("spinbutton");
    await user.clear(input);
    await user.tab();

    expect(getBoundText()).toBe("0");
    expect(input).toHaveValue(0);
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/pull/2384
  it("should default to min when allowEmpty is false, min is defined, and input is cleared", async () => {
    render(NumberInput, {
      props: { allowEmpty: false, min: 4, value: 10 },
    });

    const input = screen.getByRole("spinbutton");
    await user.clear(input);
    await user.tab();

    expect(getBoundText()).toBe("4");
    expect(input).toHaveValue(4);
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/pull/2384
  it("should use default value when allowEmpty is false and incrementing from null", async () => {
    render(NumberInput, {
      props: { allowEmpty: false, value: null, min: 5 },
    });

    await user.click(stepper("Increment"));

    expect(getBoundText()).toBe("6");
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/pull/2384
  it("should use default value when allowEmpty is false and decrementing from null", async () => {
    render(NumberInput, {
      props: { allowEmpty: false, value: null },
    });

    await user.click(stepper("Decrement"));

    expect(getBoundText()).toBe("-1");
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/pull/2384
  it("should preserve null value when allowEmpty is true and input is cleared", async () => {
    render(NumberInput, { props: { allowEmpty: true, value: 5 } });

    const input = screen.getByRole("spinbutton");
    await user.clear(input);
    await user.tab();

    expect(getBoundText()).toBe("null");
    expect(input).toHaveValue(null);
  });

  it("should not set error state when readonly and invalid", () => {
    render(NumberInput, {
      props: { readonly: true, invalid: true, invalidText: "Invalid" },
    });

    const input = screen.getByRole("textbox");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("should support restProps passthrough", () => {
    render(NumberInput, {
      props: {
        title: "Custom title",
      },
    });

    const input = screen.getByLabelText("Clusters");
    expect(input).toHaveAttribute("title", "Custom title");
  });

  it("should render value as empty string when null", () => {
    render(NumberInput, { props: { value: null } });

    const input = screen.getByLabelText("Clusters");
    expect(input).toHaveValue(null);
  });

  it("should set the value to null when typing a lone minus in text mode", async () => {
    render(NumberInput, {
      props: { allowDecimal: true, allowEmpty: true, value: 3 },
    });

    const input = screen.getByRole("textbox");
    await user.type(input, "-", {
      initialSelectionStart: 0,
      initialSelectionEnd: 1,
    });
    expect(input).toHaveValue("-");
    expect(getBoundText()).toBe("null");

    await user.type(input, "5");
    expect(input).toHaveValue("-5");
    expect(getBoundText()).toBe("-5");
  });

  it("should normalize invalid input to last valid value on blur in allowDecimal mode", async () => {
    render(NumberInput, {
      props: { allowDecimal: true, allowEmpty: true, value: null },
    });

    const input = screen.getByRole("textbox");
    assert(input instanceof HTMLInputElement);

    await user.type(input, "1.5.");
    expect(input.value).toBe("1.5.");
    expect(getBoundText()).toBe("1.5");

    await user.tab();
    expect(input.value).toBe("1.5");
    expect(getBoundText()).toBe("1.5");
  });

  describe("decimal separator normalization", () => {
    it.each([
      ["3,14", 3.14, "comma (European)"],
      ["1.000,5", 1000.5, "European thousands with comma decimal"],
      ["1.000.000,5", 1000000.5, "European millions"],
      ["1,000,000.5", 1000000.5, "English millions"],
      ["abc", null, "invalid input"],
    ] as const)(
      "should parse '%s' as %s (%s)",
      async (input, expectedValue, _description) => {
        render(NumberInput, {
          props: { allowDecimal: true, allowEmpty: true },
        });

        const inputEl = screen.getByRole("textbox");
        await user.clear(inputEl);
        await user.type(inputEl, input);
        await user.tab();

        expect(getBoundText()).toBe(String(expectedValue));
      },
    );

    it("should parse empty input as null after blur", async () => {
      render(NumberInput, {
        props: { allowDecimal: true, allowEmpty: true },
      });

      const inputEl = screen.getByRole("textbox");
      await user.clear(inputEl);
      await user.tab();

      expect(getBoundText()).toBe("null");
    });
  });

  describe("stepStartValue", () => {
    it("should jump to stepStartValue when decrementing from null", async () => {
      render(NumberInput, {
        props: { allowEmpty: true, value: null, stepStartValue: 10 },
      });

      await user.click(stepper("Decrement"));

      expect(getBoundText()).toBe("10");
    });

    it("should jump to stepStartValue when incrementing from zero", async () => {
      render(NumberInput, {
        props: { value: 0, stepStartValue: 10 },
      });

      await user.click(stepper("Increment"));

      expect(getBoundText()).toBe("10");
    });

    it("should step normally after the first click", async () => {
      render(NumberInput, {
        props: { allowEmpty: true, value: null, stepStartValue: 10 },
      });

      await user.click(stepper("Increment"));
      expect(getBoundText()).toBe("10");

      await user.click(stepper("Increment"));
      expect(getBoundText()).toBe("11");
    });

    it("should jump to stepStartValue in allowDecimal mode when stepping from null", async () => {
      render(NumberInput, {
        props: {
          allowDecimal: true,
          allowEmpty: true,
          value: null,
          stepStartValue: 5,
        },
      });

      await user.click(stepper("Increment"));
      expect(getBoundText()).toBe("5");
    });
  });

  describe("auto min/max validation", () => {
    it("should not auto-invalidate when value equals min (boundary)", () => {
      render(NumberInput, { props: { min: 5, max: 20, value: 5 } });

      const input = screen.getByRole("spinbutton");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should not auto-invalidate when value equals max (boundary)", () => {
      render(NumberInput, { props: { min: 5, max: 20, value: 20 } });

      const input = screen.getByRole("spinbutton");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should not auto-invalidate when value is null with bounds set", () => {
      render(NumberInput, {
        props: { min: 5, max: 20, value: null, allowEmpty: true },
      });

      const input = screen.getByRole("spinbutton");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should show invalid icon and error text when auto-invalid with invalidText", () => {
      render(NumberInput, {
        props: { max: 10, value: 15, invalidText: "Must be 10 or less" },
      });

      const input = screen.getByLabelText("Clusters");
      const numberWrapper = input.closest(".bx--number");
      expect(
        numberWrapper?.querySelector(".bx--number__invalid"),
      ).toBeInTheDocument();
      expect(screen.getByText("Must be 10 or less")).toBeInTheDocument();
    });

    it("should auto-invalidate in allowDecimal mode", () => {
      render(NumberInput, {
        props: { allowDecimal: true, min: 0, max: 10, value: 15 },
      });

      const input = screen.getByRole("textbox");
      expect(input).toHaveAttribute("aria-invalid", "true");
    });
  });

  describe("validate", () => {
    it("should show invalid when validate returns false", () => {
      render(NumberInput, {
        props: { value: 5, validate: () => false },
      });

      const input = screen.getByRole("spinbutton");
      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("should show valid when validate returns true even with autoInvalid", () => {
      render(NumberInput, {
        props: { value: 15, max: 10, validate: () => true },
      });

      const input = screen.getByRole("spinbutton");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should defer to autoInvalid when validate returns undefined", () => {
      render(NumberInput, {
        props: { value: 15, max: 10, validate: () => undefined },
      });

      const input = screen.getByRole("spinbutton");
      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("should not override explicit invalid=true when validate returns true", () => {
      render(NumberInput, {
        props: { value: 5, invalid: true, validate: () => true },
      });

      const input = screen.getByRole("spinbutton");
      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("should receive the displayed text and locale as arguments", () => {
      const validateFn = vi.fn(() => undefined);
      render(NumberInput, {
        props: { value: 1234.5, locale: "de-DE", validate: validateFn },
      });

      expect(validateFn).toHaveBeenCalledWith("1.234,5", "de-DE");
    });

    it("should receive undefined as locale when no locale prop", () => {
      const validateFn = vi.fn(() => undefined);
      render(NumberInput, {
        props: { value: 5, validate: validateFn },
      });

      expect(validateFn).toHaveBeenCalledWith("5", undefined);
    });
  });

  describe("locale", () => {
    it("should format value on blur", async () => {
      render(NumberInput, {
        props: { locale: "en-US", value: null, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);
      await user.type(input, "1234.5");
      await user.tab();

      expect(getBoundText()).toBe("1234.5");
      expect(input.value).toBe("1,234.5");
    });

    it("reformats the value when formatOptions change", async () => {
      const { rerender } = render(NumberInput, {
        props: { locale: "en-US", value: 1000 },
      });

      const input = screen.getByRole("textbox");
      expect(input).toHaveValue("1,000");

      await rerender({ formatOptions: { minimumFractionDigits: 2 } });
      expect(input).toHaveValue("1,000.00");
    });

    it("should update formatting when value changes programmatically", async () => {
      const { rerender } = render(NumberInput, {
        props: { locale: "de-DE", value: 100, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);
      expect(input.value).toBe("100");

      rerender({ locale: "de-DE", value: 1234.5, allowEmpty: true });
      await tick();
      expect(input.value).toBe("1.234,5");

      rerender({ locale: "de-DE", value: null, allowEmpty: true });
      await tick();
      expect(input.value).toBe("");
    });

    it("should parse locale input with group separators", async () => {
      render(NumberInput, {
        props: { locale: "de-DE", value: null, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);
      await user.type(input, "1.234,56");
      await user.tab();

      expect(getBoundText()).toBe("1234.56");
    });

    it.each([
      ["en-US", "0,75"],
      ["en-US", "1.234,56"],
      ["de-DE", "12.5"],
    ])(
      "should be invalid, not another number, for a misplaced group separator in %s (%s)",
      async (locale, text) => {
        render(NumberInput, {
          props: { locale, value: 8, invalidText: "Not a number" },
        });

        const input = screen.getByRole("textbox");
        await user.clear(input);
        await user.type(input, text);
        expect(input).not.toHaveAttribute("aria-invalid");
        await user.tab();

        expect(getBoundText()).toBe("null");
        expect(input).toHaveValue(text);
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByText("Not a number")).toBeInTheDocument();

        await user.clear(input);
        await user.type(input, "5");
        await user.tab();
        expect(getBoundText()).toBe("5");
        expect(input).not.toHaveAttribute("aria-invalid");
      },
    );

    it("should be invalid as soon as a misplaced group separator is pasted", async () => {
      render(NumberInput, { props: { locale: "en-US", value: 1234 } });

      const input = screen.getByRole("textbox");
      await fireEvent.input(input, {
        target: { value: "1,23,45" },
        inputType: "insertFromPaste",
      });

      expect(getBoundText()).toBe("null");
      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it.each([
      { by: "autofill", init: {} },
      { by: "dictation", init: { inputType: "insertText", data: "12.34" } },
      { by: "a suggestion", init: { inputType: "insertReplacementText" } },
    ])(
      "should be invalid when $by replaces a formatted value with a misplaced group separator",
      async ({ init }) => {
        render(NumberInput, { props: { locale: "de", value: 1234.5 } });
        const input = screen.getByRole("textbox");
        expect(input).toHaveValue("1.234,5");

        await fireEvent.input(input, { target: { value: "12.34" }, ...init });
        await fireEvent.change(input);

        expect(input).toBeInvalid();
        expect(input).toHaveValue("12.34");
        expect(getBoundText()).toBe("null");
      },
    );

    it.each([
      { props: { locale: "en-US" }, text: "USD 5" },
      { props: { allowDecimal: true }, text: "1.5k" },
      {
        props: {
          locale: "en-US",
          formatOptions: { style: "unit", unit: "meter" } as const,
        },
        text: "5 mm",
      },
    ])(
      "should keep pasted text that isn't a number: $text",
      async ({ props, text }) => {
        const onchange = vi.fn();
        render(NumberInput, { props: { ...props, value: 1234, onchange } });
        const input = screen.getByRole("textbox");

        await fireEvent.input(input, {
          target: { value: text },
          inputType: "insertFromPaste",
        });
        expect(input).toHaveAccessibleErrorMessage("Enter a number");
        await fireEvent.input(input, { target: { value: `${text}!` } });
        await fireEvent.change(input);

        expect(input).toHaveValue(`${text}!`);
        expect(input).toBeInvalid();
        expect(getBoundText()).toBe("null");
        expect(onchange.mock.lastCall?.[0].detail).toBeNull();

        await user.clear(input);
        await user.type(input, "5");
        expect(input).toBeValid();
      },
    );

    it("should read a pasted number with groups with allowDecimal", async () => {
      render(NumberInput, { props: { allowDecimal: true, value: 1 } });
      const input = screen.getByRole("textbox");

      await fireEvent.input(input, {
        target: { value: "1,234.50" },
        inputType: "insertFromPaste",
      });

      expect(input).toBeValid();
      expect(getBoundText()).toBe("1234.5");
    });

    it("should be invalid, not 0, after a paste a native field can't read", async () => {
      render(NumberInput, { props: { value: 30 } });
      const input = screen.getByRole("spinbutton");

      await fireEvent.input(input, {
        target: { value: "abc" },
        inputType: "insertFromPaste",
      });
      await fireEvent.change(input);

      expect(input).toBeInvalid();
      expect(getBoundText()).toBe("null");

      await user.click(input);
      await user.keyboard("{PageUp}");
      expect(input).toBeValid();
    });

    it.each([
      {
        locale: "en-US",
        text: "1.234,56",
        value: "1234.56",
        shown: "1,234.56",
      },
      { locale: "en-US", text: "48'200.00", value: "48200", shown: "48,200" },
      { locale: "en-US", text: "0,75", value: "0.75", shown: "0.75" },
      { locale: "en-US", text: "48.200", value: "48.2", shown: "48.2" },
      { locale: "de-DE", text: "48.200", value: "48200", shown: "48.200" },
      {
        locale: "en-US",
        formatOptions: { style: "percent" } as const,
        text: "26,0 %",
        value: "0.26",
        shown: "26%",
      },
      {
        locale: "en-US",
        formatOptions: { style: "unit", unit: "kilogram" } as const,
        text: "12,5 kilograms",
        value: "12.5",
        shown: "12.5 kg",
      },
    ])(
      "should read a pasted $text in $locale",
      async ({ text, value, shown, ...props }) => {
        render(NumberInput, { props: { ...props, value: 1 } });
        const input = screen.getByRole("textbox");

        await fireEvent.input(input, {
          target: { value: text },
          inputType: "insertFromPaste",
        });
        expect(getBoundText()).toBe(value);
        await fireEvent.change(input);

        expect(getBoundText()).toBe(value);
        expect(input).toHaveValue(shown);
        expect(input).toBeValid();
      },
    );

    it("should read digits pasted between others as an edit", async () => {
      render(NumberInput, { props: { locale: "en-US", value: 1234.5 } });
      const input = screen.getByRole("textbox");

      await fireEvent.input(input, {
        target: { value: "1,29934.5" },
        inputType: "insertFromPaste",
        data: "99",
      });
      await fireEvent.change(input);

      expect(input).toHaveValue("129,934.5");
    });

    it("should reject a group separator that was typed, not one that Backspace moved", async () => {
      render(NumberInput, { props: { locale: "en-US", value: 1234 } });

      const input = screen.getByRole("textbox");
      await user.click(input);
      await user.keyboard("{End}{Backspace}");
      expect(input).toHaveValue("1,23");
      await user.tab();
      expect(getBoundText()).toBe("123");
      expect(input).toHaveValue("123");

      await user.clear(input);
      await user.type(input, "1,23");
      await user.tab();
      expect(getBoundText()).toBe("null");
    });

    it("should step from the start after an invalid group separator", async () => {
      render(NumberInput, { props: { locale: "en-US", value: 8, min: 2 } });

      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "0,75");
      await user.tab();
      expect(input).toHaveAttribute("aria-invalid", "true");
      await user.click(input);
      await user.keyboard("{ArrowUp}");

      expect(getBoundText()).toBe("3");
      expect(input).toHaveValue("3");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should update separator cache when locale changes", async () => {
      const { rerender } = render(NumberInput, {
        props: { locale: "en-US", value: null, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);

      await user.type(input, "1,234.5");
      await user.tab();
      expect(getBoundText()).toBe("1234.5");

      rerender({ locale: "de-DE", value: null, allowEmpty: true });
      await tick();

      await user.clear(input);
      await user.type(input, "1.234,5");
      await user.tab();
      expect(getBoundText()).toBe("1234.5");
    });

    it("should parse Arabic-Indic digits typed with an Arabic locale", async () => {
      // Locales like "ar-EG" render/expect Arabic-Indic digit
      // glyphs (١٢٣٤٥ etc), which JS's `Number()` can't parse directly.
      render(NumberInput, {
        props: { locale: "ar-EG", value: null, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);
      await user.type(input, "١٢٣٤٫٥");
      await user.tab();

      expect(getBoundText()).toBe("1234.5");
    });

    // The text a formatted number displays reads back as the same number:
    // currency, percent and unit symbols are not part of the value, and a
    // locale's money can use different marks than its plain numbers (fr-CH).
    it.each([
      ["en-US", { style: "currency", currency: "USD" }, "$1,234.56", "1234.56"],
      [
        "en-US",
        { style: "currency", currency: "USD" },
        "-$1,234.56",
        "-1234.56",
      ],
      [
        "de-DE",
        { style: "currency", currency: "EUR" },
        "1.234,56 €",
        "1234.56",
      ],
      [
        "fr-CH",
        { style: "currency", currency: "CHF" },
        "1'234.56 CHF",
        "1234.56",
      ],
      [
        "en-US",
        { style: "currency", currency: "EUR" },
        "EUR 48,200.50",
        "48200.5",
      ],
      ["en-US", { style: "percent" }, "26%", "0.26"],
      ["en-US", { style: "unit", unit: "kilogram" }, "12.5 kg", "12.5"],
      // The symbol holds dots, and bidi marks wrap the number.
      [
        "ar-EG",
        { style: "currency", currency: "EGP" },
        "\u200f١٢٫٥٠ ج.م.\u200f",
        "12.5",
      ],
    ] as const)(
      "should read back the formatted text in %s %j (%s)",
      async (locale, formatOptions, text, expected) => {
        render(NumberInput, {
          props: { locale, formatOptions, value: null, allowEmpty: true },
        });

        const input = screen.getByRole("textbox");
        assert(input instanceof HTMLInputElement);
        await fireEvent.input(input, { target: { value: text } });
        await fireEvent.change(input);

        expect(getBoundText()).toBe(expected);
      },
    );

    it.each([
      [{ locale: "en-US", prefix: "$" }, "$48,200", "48,200", "48200"],
      [{ locale: "de-DE", suffix: "€" }, "-1.234,5 €", "-1.234,5", "-1234.5"],
      [{ locale: "en-US", suffix: "%" }, "26%", "26", "26"],
      [{ allowDecimal: true, suffix: "GiB" }, "1.50 GiB", "1.50", "1.5"],
      [{ allowDecimal: true, suffix: "m2" }, "12 m2", "12", "12"],
      // Without its sign, it would be another number.
      [{ allowDecimal: true, prefix: "-" }, "-5", "-5", "-5"],
    ])(
      "reads its own prefix and suffix with a number: %j, %s",
      async (props, text, shown, expected) => {
        render(NumberInput, { props: { ...props, value: 1 } });

        const input = screen.getByRole("textbox");
        await fireEvent.input(input, {
          target: { value: text },
          inputType: "insertFromPaste",
        });
        expect(getBoundText()).toBe(expected);
        expect(input).not.toHaveAttribute("aria-invalid");
        await fireEvent.change(input);
        expect(input).toHaveValue(shown);
        expect(getBoundText()).toBe(expected);
      },
    );

    // Text the locale never puts beside a number is a typo, so the field
    // keeps its value.
    it.each([
      ["en-US", { style: "currency", currency: "USD" }, "abc5def"],
      ["en-US", { style: "currency", currency: "USD" }, "EUR 5"],
      ["en-US", { style: "percent" }, "a12b"],
    ] as const)(
      "should reject stray text around the number in %s %j (%s)",
      async (locale, formatOptions, text) => {
        render(NumberInput, {
          props: { locale, formatOptions, value: 1, allowEmpty: true },
        });

        const input = screen.getByRole("textbox");
        assert(input instanceof HTMLInputElement);
        await fireEvent.input(input, { target: { value: text } });
        await fireEvent.change(input);

        expect(getBoundText()).toBe("1");
      },
    );

    it("should fall back to standard parsing when locale is removed", async () => {
      const { rerender } = render(NumberInput, {
        props: { locale: "de-DE", value: 1234.5, allowEmpty: true },
      });

      const input = screen.getByRole("textbox");
      assert(input instanceof HTMLInputElement);
      expect(input.value).toBe("1.234,5");

      rerender({ locale: undefined, value: 1234.5, allowEmpty: true });
      await tick();

      const spinbutton = screen.getByRole("spinbutton");
      expect(spinbutton).toHaveAttribute("type", "number");
      expect(spinbutton).toHaveValue(1234.5);
    });

    it("reads a plain space as the group separator of a locale that uses a no-break one", async () => {
      render(NumberInput, { props: { locale: "sv-SE", value: 1 } });

      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "1 234,5");
      await user.tab();

      expect(getBoundText()).toBe("1234.5");
    });

    it("reuses a single Intl.NumberFormat instance across instances with the same locale", () => {
      const OriginalNumberFormat = Intl.NumberFormat;
      class MockNumberFormat extends OriginalNumberFormat {}
      const spy = vi.spyOn(Intl, "NumberFormat").mockImplementation(
        // `bun:test` takes only a function of the spied type, which a class
        // isn't; it constructs one as `new Intl.NumberFormat()` does.
        MockNumberFormat as unknown as typeof Intl.NumberFormat,
      );

      render(NumberInput, { props: { locale: "fr-FR", value: 1 } });
      render(NumberInput, { props: { locale: "fr-FR", value: 2 } });
      render(NumberInput, { props: { locale: "fr-FR", value: 3 } });

      const calls = spy.mock.calls.filter(([loc]) => loc === "fr-FR");
      expect(calls).toHaveLength(1);

      spy.mockRestore();
    });
  });

  describe("currency", () => {
    /** Paste over the whole text, or `data` into the middle of it. */
    const paste = (input: HTMLElement, text: string, data = text) =>
      fireEvent.input(input, {
        target: { value: text },
        inputType: "insertFromPaste",
        data,
      });

    const props = { value: 48200.5, currency: "EUR", hideSteppers: true };

    it.each([
      { locale: undefined, text: "48,200.50", sign: "before" },
      { locale: "de-DE", text: "48.200,50", sign: "after" },
    ])(
      "shows the sign $sign the number in $locale",
      ({ locale, text, sign }) => {
        render(NumberInput, { props: { ...props, locale } });

        const input = screen.getByRole("textbox", { description: "€" });
        expect(input).toHaveValue(text);
        const side = sign === "before" ? "start" : "end";
        expect(screen.getByText("€")).toHaveClass(`bx--field-affix--${side}`);
      },
    );

    it("reads a pasted amount of another locale, and formats it on leaving", async () => {
      const onchange = vi.fn();
      render(NumberInput, { props: { ...props, onchange } });
      const input = screen.getByRole("textbox");

      await paste(input, "1.234,56 €");
      expect(screen.getByTestId("bound")).toHaveTextContent("1234.56");
      expect(input).toHaveValue("1.234,56 €");

      await fireEvent.change(input);
      expect(input).toHaveValue("1,234.56");
      expect(onchange.mock.calls.map(([event]) => event.detail)).toEqual([
        1234.56,
      ]);
    });

    it("keeps an amount in another currency, without a value", async () => {
      render(NumberInput, {
        props: { ...props, invalidText: "Enter an amount in euros." },
      });
      const input = screen.getByRole("textbox");

      await paste(input, "$12,500.00");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter an amount in euros.",
      );
      await fireEvent.change(input);

      expect(input).toHaveValue("$12,500.00");
      expect(input).toBeInvalid();
      expect(screen.getByTestId("bound")).toHaveTextContent("null");
    });

    it("keeps typed text that isn't an amount, with an error on leaving", async () => {
      render(NumberInput, { props });
      const input = screen.getByRole("textbox");

      await user.clear(input);
      await user.type(input, "12 or 13");
      expect(input).toBeValid();
      await user.tab();

      expect(input).toHaveValue("12 or 13");
      expect(screen.getByRole("alert")).toHaveTextContent("Enter a number");
    });

    it("reads kept text again when the currency changes", async () => {
      const onchange = vi.fn();
      const { rerender } = render(NumberInput, {
        props: { ...props, onchange },
      });
      const input = screen.getByRole("textbox");
      await paste(input, "$12,500");
      await fireEvent.change(input);

      await rerender({ ...props, onchange, value: null, currency: "USD" });

      expect(input).toHaveValue("12,500.00");
      expect(input).toBeValid();
      expect(screen.getByTestId("bound")).toHaveTextContent("12500");
      expect(onchange.mock.lastCall?.[0].detail).toBe(12500);
    });

    it.each([
      { piece: "99", text: "48,99200.50", value: "4899200.5", shown: true },
      { piece: "1.5", text: "48,1.5200.50", value: "null", shown: false },
    ])(
      "reads the whole text after $piece is pasted into it",
      async ({ piece, text, value, shown }) => {
        render(NumberInput, { props });
        const input = screen.getByRole("textbox");

        await paste(input, text, piece);
        await fireEvent.change(input);

        expect(screen.getByTestId("bound")).toHaveTextContent(value);
        expect(input).toHaveValue(shown ? "4,899,200.50" : text);
      },
    );

    it("keeps the digits when one is deleted from a formatted amount", async () => {
      render(NumberInput, { props });
      const input = screen.getByRole("textbox");

      await fireEvent.input(input, {
        target: { value: "48,20.50" },
        inputType: "deleteContentBackward",
      });
      await fireEvent.change(input);

      expect(input).toHaveValue("4,820.50");
    });

    it("changes the sign and the digits with the currency and locale, not the value", async () => {
      const { rerender } = render(NumberInput, { props });
      const input = screen.getByRole("textbox", { description: "€" });

      await rerender({ ...props, currency: "KWD", locale: "de-DE" });
      expect(input).toHaveValue("48.200,500");
      expect(input).toHaveAccessibleDescription("KWD");

      await rerender({ ...props, currency: "JPY" });
      expect(input).toHaveAccessibleDescription("¥");
      expect(screen.getByTestId("bound")).toHaveTextContent("48200.5");
    });

    it.each([
      { currency: "EUR", text: "48.200" },
      { currency: "JPY", text: "12.345" },
    ])(
      "keeps $text $currency as an error, not as a smaller amount",
      async ({ currency, text }) => {
        render(NumberInput, { props: { ...props, currency } });
        const input = screen.getByRole("textbox");

        await user.clear(input);
        await user.type(input, text);
        await user.tab();

        expect(input).toHaveValue(text);
        expect(input).toBeInvalid();
        expect(screen.getByTestId("bound")).toHaveTextContent("null");
      },
    );

    it("keeps the cents when stepping", async () => {
      render(NumberInput, { props: { ...props, value: 12.5 } });

      await user.click(screen.getByRole("textbox"));
      await user.keyboard("{ArrowUp}");

      expect(screen.getByRole("textbox")).toHaveValue("13.50");
    });

    it("is invalid out of range", async () => {
      render(NumberInput, { props: { ...props, min: 0, max: 1000 } });
      const input = screen.getByRole("textbox");
      expect(input).toBeInvalid();

      await paste(input, "1.000,00 €");
      expect(input).toBeValid();
      await paste(input, "(12.50)");
      expect(input).toBeInvalid();
    });
  });

  describe("click:stepper event", () => {
    it.each([
      ["up", "Increment", 6],
      ["down", "Decrement", 4],
    ] as const)(
      "should dispatch click:stepper with direction '%s' on %s click",
      async (direction, name, value) => {
        const mockHandler = vi.fn();
        render(NumberInput, {
          props: { value: 5, onclickstepper: mockHandler },
        });

        await user.click(stepper(name));

        expect(mockHandler).toHaveBeenCalledTimes(1);
        expect(mockHandler.mock.calls[0][0].detail).toEqual({
          value,
          direction,
        });
      },
    );

    it("should not dispatch click:stepper on arrow key press", async () => {
      const mockHandler = vi.fn();
      render(NumberInput, {
        props: { allowDecimal: true, value: 5, onclickstepper: mockHandler },
      });

      const input = screen.getByRole("textbox");
      await user.click(input);
      await user.keyboard("{ArrowUp}");

      expect(mockHandler).not.toHaveBeenCalled();
    });
  });

  describe("held stepper", () => {
    const press = { button: 0, buttons: 1, isPrimary: true, pointerId: 1 };
    const release = { button: 0, buttons: 0, isPrimary: true, pointerId: 1 };

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("repeats after the delay, then steps once per interval", async () => {
      const onclickstepper = vi.fn();
      render(NumberInput, { props: { value: 0, onclickstepper } });
      const input = screen.getByRole("spinbutton");
      const button = screen.getByRole("button", { name: "Increment number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_DELAY_MS - 1);
      expect(input).toHaveValue(0);

      await vi.advanceTimersByTimeAsync(1);
      expect(input).toHaveValue(1);

      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_INTERVAL_MS * 3);
      expect(input).toHaveValue(4);

      // The click that ends a held press does not step again.
      await fireEvent.pointerUp(button, release);
      await fireEvent.click(button, { detail: 1 });
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_INTERVAL_MS * 3);
      expect(input).toHaveValue(4);
      expect(onclickstepper).toHaveBeenCalledTimes(1);
      expect(onclickstepper.mock.calls[0][0].detail).toEqual({
        value: 4,
        direction: "up",
      });
    });

    it("steps once for a press shorter than the delay", async () => {
      render(NumberInput, { props: { value: 5 } });
      const input = screen.getByRole("spinbutton");
      const button = screen.getByRole("button", { name: "Decrement number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_DELAY_MS / 2);
      await fireEvent.pointerUp(button, release);
      await fireEvent.click(button, { detail: 1 });
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_DELAY_MS * 2);

      expect(input).toHaveValue(4);
    });

    it("stops at max", async () => {
      render(NumberInput, { props: { value: 8, max: 10 } });
      const button = screen.getByRole("button", { name: "Increment number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(
        STEPPER_REPEAT_DELAY_MS + STEPPER_REPEAT_INTERVAL_MS * 5,
      );

      expect(screen.getByRole("spinbutton")).toHaveValue(10);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("stops at min in text mode", async () => {
      render(NumberInput, {
        props: { value: 1.5, min: 0, step: 0.5, allowDecimal: true },
      });
      const button = screen.getByRole("button", { name: "Decrement number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(
        STEPPER_REPEAT_DELAY_MS + STEPPER_REPEAT_INTERVAL_MS * 5,
      );

      expect(screen.getByRole("textbox")).toHaveValue("0");
      expect(vi.getTimerCount()).toBe(0);
    });

    it("stops when the pointer leaves, and a later click steps once", async () => {
      render(NumberInput, { props: { value: 0 } });
      const input = screen.getByRole("spinbutton");
      const button = screen.getByRole("button", { name: "Increment number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_DELAY_MS);
      await fireEvent.pointerLeave(button, press);
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_INTERVAL_MS * 3);
      expect(input).toHaveValue(1);

      await fireEvent.click(button);
      expect(input).toHaveValue(2);
    });

    it("does not repeat when read-only", async () => {
      render(NumberInput, { props: { value: 0, readonly: true } });
      const button = screen.getByRole("button", { name: "Increment number" });

      await fireEvent.pointerDown(button, press);
      await vi.advanceTimersByTimeAsync(STEPPER_REPEAT_DELAY_MS * 2);

      expect(screen.getByRole("textbox")).toHaveValue("0");
    });
  });

  describe("blur:stepper event", () => {
    it.each([
      ["up", "Increment"],
      ["down", "Decrement"],
    ] as const)(
      "should dispatch blur:stepper with direction '%s' on %s blur",
      (direction, name) => {
        const mockHandler = vi.fn();
        render(NumberInput, {
          props: { value: 5, onblurstepper: mockHandler },
        });

        stepper(name).focus();
        stepper(name).blur();

        expect(mockHandler).toHaveBeenCalledTimes(1);
        expect(mockHandler.mock.calls[0][0].detail).toEqual({
          value: 5,
          direction,
          event: expect.any(FocusEvent),
        });
      },
    );
  });

  describe("disableWheel", () => {
    it.each([
      { props: { disableWheel: true }, prevented: true },
      { props: {}, prevented: false },
      { props: { disableWheel: true, allowDecimal: true }, prevented: true },
    ])(
      "should prevent the wheel only with disableWheel: %j",
      async ({ props, prevented }) => {
        render(NumberInput, { props: { value: 5, ...props } });

        const kept = await fireEvent.wheel(screen.getByLabelText("Clusters"), {
          deltaY: -100,
        });
        expect(kept).toBe(!prevented);
      },
    );
  });

  describe("text mode parity with type=number attributes", () => {
    it("should have min, max, and step attributes when allowDecimal is true", () => {
      render(NumberInput, {
        props: { allowDecimal: true, min: 0, max: 100, step: 0.5, value: 50 },
      });

      const input = screen.getByLabelText("Clusters");
      expect(input).toHaveAttribute("min", "0");
      expect(input).toHaveAttribute("max", "100");
      expect(input).toHaveAttribute("step", "0.5");
    });
  });

  describe("scrubbable", () => {
    const scrub = async (label: HTMLElement, moves: PointerEventInit[]) => {
      await fireEvent.pointerDown(label, { clientX: 100, pointerId: 1 });
      for (const move of moves) {
        // eslint-disable-next-line no-await-in-loop -- sequential drag steps
        await fireEvent.pointerMove(label, { pointerId: 1, ...move });
      }
      await fireEvent.pointerUp(label, { pointerId: 1 });
    };

    it("steps the value by dragging the label and commits once", async () => {
      const onchange = vi.fn();
      const oninput = vi.fn();
      render(NumberInput, {
        props: { value: 10, scrubbable: true, onchange, oninput },
      });
      const label = screen.getByText("Clusters");
      expect(label).toHaveClass("bx--label--scrubbable");

      // 2px is no step yet; at 9px, 2 steps with 1px carried; 4px more is
      // the third.
      await scrub(label, [
        { clientX: 102 },
        { clientX: 109 },
        { clientX: 113 },
      ]);

      expect(screen.getByRole("spinbutton")).toHaveValue(13);
      expect(oninput.mock.calls.map(([e]) => e.detail)).toEqual([12, 13]);
      expect(onchange).toHaveBeenCalledTimes(1);
      expect(onchange.mock.calls[0][0].detail).toBe(13);
    });

    it.each(["disabled", "readonly"] as const)(
      "ends a scrub when %s turns on mid-drag",
      async (state) => {
        const onchange = vi.fn();
        const { rerender } = render(NumberInput, {
          props: { scrubbable: true, onchange },
        });
        const label = screen.getByText("Clusters");

        await fireEvent.pointerDown(label, { clientX: 100, pointerId: 1 });
        await fireEvent.pointerMove(label, { clientX: 109, pointerId: 1 });
        await rerender({ [state]: true });
        await fireEvent.pointerMove(label, { clientX: 140, pointerId: 1 });

        expect(screen.getByTestId("bound")).toHaveTextContent("2");
        expect(onchange).toHaveBeenCalledTimes(1);
        expect(onchange.mock.calls[0][0].detail).toBe(2);
      },
    );

    it("moves 10 steps per 4px with Shift and clamps to min and max", async () => {
      render(NumberInput, {
        props: { value: 10, min: 0, max: 30, scrubbable: true },
      });
      const label = screen.getByText("Clusters");

      await scrub(label, [{ clientX: 104, shiftKey: true }]);
      expect(screen.getByRole("spinbutton")).toHaveValue(20);

      await scrub(label, [{ clientX: 112, shiftKey: true }]);
      expect(screen.getByRole("spinbutton")).toHaveValue(30);

      await scrub(label, [{ clientX: 0 }]);
      expect(screen.getByRole("spinbutton")).toHaveValue(5);
    });

    it("rounds decimal steps in text mode", async () => {
      render(NumberInput, {
        props: { value: 0.2, step: 0.1, allowDecimal: true, scrubbable: true },
      });
      const label = screen.getByText("Clusters");

      await scrub(label, [{ clientX: 104 }]);

      expect(screen.getByRole("textbox")).toHaveValue("0.3");
    });

    it('raises the value dragging left under dir="rtl"', async () => {
      document.documentElement.setAttribute("dir", "rtl");
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      render(NumberInput, { props: { value: 10, scrubbable: true } });
      const label = screen.getByText("Clusters");

      await scrub(label, [{ clientX: 92 }]);
      expect(screen.getByRole("spinbutton")).toHaveValue(12);

      await scrub(label, [{ clientX: 104 }]);
      expect(screen.getByRole("spinbutton")).toHaveValue(11);
    });

    it("does not dispatch change for a press without enough travel", async () => {
      const onchange = vi.fn();
      render(NumberInput, { props: { value: 10, scrubbable: true, onchange } });

      await scrub(screen.getByText("Clusters"), [{ clientX: 103 }]);

      expect(onchange).not.toHaveBeenCalled();
      expect(screen.getByRole("spinbutton")).toHaveValue(10);
    });

    it.each([
      { name: "off by default", props: {} },
      { name: "disabled", props: { scrubbable: true, disabled: true } },
      { name: "read-only", props: { scrubbable: true, readonly: true } },
    ])("does not scrub when $name", async ({ props }) => {
      render(NumberInput, { props: { value: 10, ...props } });
      const label = screen.getByText("Clusters");

      await scrub(label, [{ clientX: 140 }]);

      expect(label).not.toHaveClass("bx--label--scrubbable");
      // Read-only renders as a text input, so look it up by its label.
      expect(screen.getByLabelText("Clusters")).toHaveValue(
        "readonly" in props ? "10" : 10,
      );
    });
  });
});
