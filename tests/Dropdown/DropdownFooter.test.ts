import {
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/svelte";
import type Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import DropdownFooter from "./DropdownFooter.test.svelte";

const items = [
  { id: "main", text: "main" },
  { id: "pgpool", text: "mei/pgpool" },
];

function setup(props: Partial<ComponentProps<Dropdown>> = {}) {
  const onClose = vi.fn();
  render(DropdownFooter, {
    labelText: "Branch",
    items,
    selectedId: "main",
    ...props,
    onclose: onClose,
  });
  return { field: screen.getByRole("combobox", { name: "Branch" }), onClose };
}

const action = () => screen.getByRole("button", { name: "New branch" });
const link = () => screen.getByRole("link", { name: "All versions" });

describe.each([
  { place: "in place", portalMenu: false },
  { place: "in a portal", portalMenu: true },
])("Dropdown footer, $place", ({ portalMenu }) => {
  it("Tab goes from the field to the footer and Escape goes back", async () => {
    const { field, onClose } = setup({ portalMenu });
    await user.click(field);
    expect(screen.getByRole("listbox")).not.toContainElement(action());

    await user.tab();
    expect(action()).toHaveFocus();
    await user.tab({ shift: true });
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-expanded", "true");

    await user.tab();
    await user.keyboard("{Escape}");
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-expanded", "false");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith({ trigger: "escape-key" });
  });

  it("goes back to the search it came from", async () => {
    const { field } = setup({
      portalMenu,
      search: matchWords,
      searchLabelText: "Find a branch",
    });
    await user.click(field);
    const search = screen.getByRole("combobox", { name: "Find a branch" });
    expect(search).toHaveFocus();
    await user.tab();
    expect(action()).toHaveFocus();
    await user.tab({ shift: true });
    expect(search).toHaveFocus();
  });
});

describe("Dropdown footer", () => {
  it("returns the focus to the field when an action closes the menu", async () => {
    const { field } = setup();
    await user.click(field);
    await user.click(action());
    expect(field).toHaveAttribute("aria-expanded", "false");
    expect(field).toHaveFocus();
  });

  it("follows a link", async () => {
    const { field } = setup();
    await user.click(field);
    const click = createEvent.click(link());
    await fireEvent(link(), click);
    expect(click.defaultPrevented).toBe(false);
  });
});
