import { render, screen } from "@testing-library/svelte";
import SelectItem from "./SelectItem.test.svelte";
import { expectProbe, probe } from "./probe";

describe("SelectItem rest props", () => {
  it("forwards rest props to the option next to its class and style", () => {
    render(SelectItem, {
      props: { ...probe, title: "Virginia", label: "US East (Virginia)" },
    });

    const option = expectProbe("option", "bx--select-option");
    expect(option).toHaveAttribute("title", "Virginia");
    expect(option).toHaveAttribute("label", "US East (Virginia)");
    expect(screen.getByRole("combobox")).toContainElement(option);
  });
});
