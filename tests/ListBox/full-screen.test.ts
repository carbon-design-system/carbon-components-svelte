import { render, screen } from "@testing-library/svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import { user } from "../utils/user";

const items = [
  { id: "0", text: "Dallas" },
  { id: "1", text: "Frankfurt" },
  { id: "2", text: "Sydney" },
];

const optionNames = () =>
  screen.queryAllByRole("option").map((option) => option.textContent?.trim());

describe("fullScreen on a phone", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (media: string) => ({
      media,
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("clears the search of a ComboBox, not its selection", async () => {
    render(ComboBox, {
      props: { labelText: "Region", items, selectedId: "1", fullScreen: true },
    });
    const input = screen.getByRole<HTMLInputElement>("combobox");
    expect(input.inputMode).toBe("none");

    await user.click(input);
    expect(input).toHaveValue("");
    expect(input.inputMode).not.toBe("none");

    await user.type(input, "syd");
    await user.click(
      screen.getByRole("button", { name: "Clear search input" }),
    );
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(input).toHaveValue("Frankfurt");
  });

  it("keeps the list of a MultiSelect open when its search is cleared", async () => {
    render(MultiSelect, {
      props: {
        labelText: "Regions",
        items,
        selectedIds: ["1"],
        filterable: true,
        filterItem: (item: { text: string }, value: string) =>
          item.text.toLowerCase().includes(value.toLowerCase()),
        fullScreen: true,
        closeText: "Close the list",
      },
    });
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "syd");
    expect(optionNames()).toEqual(["Sydney"]);

    await user.click(
      screen.getByRole("button", { name: "Clear search input" }),
    );
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Regions" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Frankfurt" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Close the list" }),
    ).toBeInTheDocument();
  });
});
