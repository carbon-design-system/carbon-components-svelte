import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { flushFormReset } from "../utils/flush-form-reset";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import NumberRangeInput from "./NumberRangeInput.form.test.svelte";

const minInput = () => screen.getByRole("spinbutton", { name: /^Minimum/ });
const maxInput = () => screen.getByRole("spinbutton", { name: /^Maximum/ });

describe("NumberRangeInput submit", () => {
  it("blocks a submit with an empty end when allowOpen is false, and shows why", async () => {
    render(NumberRangeInput, { allowOpen: false, value: [null, null] });
    const invalidEvents: Event[] = [];
    getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(invalidEvents.length).toBeGreaterThan(0);
    expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
    expect(minInput()).toHaveAccessibleErrorMessage("Enter a minimum.");
    expect(maxInput()).toHaveAccessibleErrorMessage("Enter a maximum.");
    expect(minInput()).toHaveFocus();
  });

  it("blocks a submit with the minimum above the maximum", async () => {
    render(NumberRangeInput, { value: [100, 50] });

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(maxInput()).toHaveAccessibleErrorMessage(
      "Must not be below the minimum, 100.",
    );
    expect(maxInput()).toHaveFocus();
  });

  it("submits once the range is fixed", async () => {
    render(NumberRangeInput, { allowOpen: false, value: [10, null] });
    expect(await attemptSubmit()).toBe(false);

    await user.type(maxInput(), "20");
    await user.tab();

    expect(await attemptSubmit()).toBe(true);
    expect(Object.fromEntries(new FormData(getForm()))).toEqual({
      lo: "10",
      hi: "20",
    });
  });

  it("drops the empty-end errors when the form resets", async () => {
    render(NumberRangeInput, { allowOpen: false });
    await attemptSubmit();
    await tick();
    expect(minInput()).toHaveAttribute("aria-invalid", "true");

    getForm().reset();
    await flushFormReset();
    expect(minInput()).not.toHaveAttribute("aria-invalid");
    expect(maxInput()).not.toHaveAttribute("aria-invalid");
  });

  it("still blocks a submit when a misplaced separator gives way to another error", async () => {
    render(NumberRangeInput, { locale: "en-US", max: 10 });
    const input = screen.getByRole("textbox", { name: /^Minimum/ });
    await user.type(input, "0,75");
    await user.tab();
    await fireEvent.input(input, {
      target: { value: "20" },
      inputType: "insertFromPaste",
    });
    expect(input).toBeInvalid();
    expect(await attemptSubmit()).toBe(false);
  });

  it("blocks a submit with a misplaced group separator until the form resets", async () => {
    render(NumberRangeInput, { locale: "en-US" });
    const input = screen.getByRole("textbox", { name: /^Minimum/ });
    await user.type(input, "0,75");
    await user.tab();

    expect(await attemptSubmit()).toBe(false);
    await tick();
    expect(input).toHaveAccessibleErrorMessage("Enter a number like 12,345.6.");

    getForm().reset();
    await flushFormReset();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(await attemptSubmit()).toBe(true);
  });
});
