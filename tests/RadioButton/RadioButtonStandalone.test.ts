import { render, screen } from "@testing-library/svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import RadioButtonStandalone from "./RadioButtonStandalone.test.svelte";

describe("RadioButton (Standalone)", () => {
  it("should allow checked prop to be updated programmatically when standalone", async () => {
    const { component } = render(RadioButtonStandalone, {
      props: { checked: false },
    });

    const input = screen.getByRole("radio");
    assert(input instanceof HTMLInputElement);
    expect(input).not.toBeChecked();

    component.checked = true;
    await flushMacrotask();

    expect(input).toBeChecked();

    component.checked = false;
    await flushMacrotask();

    expect(input).not.toBeChecked();
  });
});
