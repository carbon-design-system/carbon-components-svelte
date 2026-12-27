import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import PinCodeInput from "./PinCodeInput.test.svelte";
import { getPinCodeInputs as getInputs } from "./helpers";

describe("PinCodeInput programmatic accessors", () => {
  it.each([
    { method: "focusFirstInput", value: "018", from: 3, to: 0 },
    { method: "focusLastInput", value: "018", from: 0, to: 3 },
    { method: "focusNextEmptyInput", value: "01", from: 0, to: 2 },
    { method: "focusNextEmptyInput", value: "0182", from: 0, to: 3 },
    { method: "focusNext", value: "018", from: 1, to: 2 },
    { method: "focusNext", value: "018", from: 3, to: 3 },
  ] as const)(
    "$method moves focus from segment $from to $to in $value",
    ({ method, value, from, to }) => {
      const { component } = render(PinCodeInput, { props: { value } });
      const inputs = getInputs();

      inputs[from].focus();
      component.pinCodeInput?.[method]();

      expect(inputs[to]).toHaveFocus();
    },
  );

  it("focusNext advances from the last focused segment after it loses focus", () => {
    const { component } = render(PinCodeInput, { props: { value: "018" } });
    const inputs = getInputs();

    inputs[1].focus();
    inputs[1].blur();
    component.pinCodeInput?.focusNext();

    expect(inputs[2]).toHaveFocus();
  });

  it("focusNext focuses the first segment when none are focused", () => {
    const { component } = render(PinCodeInput, { props: { value: "018" } });

    component.pinCodeInput?.focusNext();

    expect(getInputs()[0]).toHaveFocus();
  });

  it("focusNext selects text when selectTextOnFocus is passed as true", () => {
    const { component } = render(PinCodeInput, { props: { value: "018" } });
    const inputs = getInputs();
    const select = vi.spyOn(inputs[1], "select");

    inputs[0].focus();
    component.pinCodeInput?.focusNext({ selectTextOnFocus: true });

    expect(inputs[1]).toHaveFocus();
    expect(select).toHaveBeenCalled();
  });

  it.each([
    { prop: false, options: { selectTextOnFocus: true }, times: 1 },
    { prop: true, options: { selectTextOnFocus: false }, times: 0 },
    { prop: true, options: undefined, times: 1 },
  ])(
    "focusFirstInput selects $times times with the prop $prop and options $options",
    ({ prop, options, times }) => {
      const { component } = render(PinCodeInput, {
        props: { value: "018", selectTextOnFocus: prop },
      });
      const select = vi.spyOn(getInputs()[0], "select");

      component.pinCodeInput?.focusFirstInput(options);

      expect(select).toHaveBeenCalledTimes(times);
    },
  );

  it("clear empties all segments and dispatches change without moving focus by default", async () => {
    const onChange = vi.fn();
    const { component } = render(PinCodeInput, {
      props: { value: "018", onChange },
    });
    const inputs = getInputs();

    inputs[2].focus();
    component.pinCodeInput?.clear();
    await tick();

    expect(component.value).toBe("");
    for (const input of inputs) {
      expect(input).toHaveValue("");
    }
    expect(inputs[2]).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: "" }),
    );
  });

  it("clear focuses the first segment when focus is true", async () => {
    const { component } = render(PinCodeInput, { props: { value: "018" } });
    const inputs = getInputs();

    inputs[2].focus();
    component.pinCodeInput?.clear({ focus: true });
    await tick();

    expect(component.value).toBe("");
    expect(inputs[0]).toHaveFocus();
  });
});
