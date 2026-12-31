import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import FieldRepeater from "./FieldRepeater.test.svelte";
import FieldRepeaterForm from "./FieldRepeaterForm.test.svelte";

const value = () => screen.getByTestId("value").textContent;
const button = (name: string) => screen.getByRole("button", { name });
const field = (group: string) =>
  within(screen.getByRole("group", { name: group })).getByRole("textbox");

describe.each(["stack", "row"] as const)("FieldRepeater %s", (layout) => {
  const setup = (props: Record<string, unknown> = {}) =>
    render(FieldRepeater, { props: { ...props, config: { layout } } });

  it("names an entry by its value, else by its number", async () => {
    setup({ people: [{ name: "Lena" }, { name: "" }] });
    expect(field("Lena")).toHaveValue("Lena");
    expect(button("Remove Lena")).toBeInTheDocument();
    expect(button("Remove person 2")).toBeInTheDocument();

    await user.type(field("Person 2"), "Tomasz");

    expect(field("Tomasz")).toHaveFocus();
    expect(value()).toBe("Lena,Tomasz");
  });

  it("adds an entry, focuses its field and says so", async () => {
    setup();
    await user.click(button("Add another person"));
    expect(field("Person 4")).toHaveFocus();
    expect(value()).toBe("Lena,Tomasz,Ines,");
    expect(screen.getByRole("status")).toHaveTextContent("Person 4 added");
  });

  it("puts Undo in the place of a removed entry, and the entry back", async () => {
    setup();
    await user.click(button("Remove Tomasz"));

    expect(value()).toBe("Lena,Ines");
    expect(button("Undo")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Tomasz removed");
    expect(button("Undo")).toAppearAfter(field("Lena"));
    expect(button("Undo")).toAppearBefore(field("Ines"));

    await user.click(button("Undo"));

    expect(value()).toBe("Lena,Tomasz,Ines");
    expect(field("Tomasz")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("keeps the fields of the other entries", async () => {
    setup();
    const lena = field("Lena");
    const ines = field("Ines");
    await user.click(button("Remove Tomasz"));
    expect(field("Ines")).toBe(ines);
    await user.click(button("Undo"));
    expect(field("Lena")).toBe(lena);
    expect(field("Ines")).toBe(ines);
  });
});

describe("FieldRepeater", () => {
  const setup = (props: Record<string, unknown> = {}) =>
    render(FieldRepeater, { props });

  it("shows one Undo at a time, for the last removed entry", async () => {
    setup();
    await user.click(button("Remove Lena"));
    await user.click(button("Remove Ines"));
    await user.click(button("Undo"));
    expect(value()).toBe("Tomasz,Ines");
  });

  it("shows Undo, not the empty slot, after the only entry is removed", async () => {
    setup({ people: [{ name: "Lena" }] });
    await user.click(button("Remove Lena"));
    expect(button("Undo")).toBeInTheDocument();
    expect(screen.queryByText("Nobody yet")).toBeNull();

    await user.click(button("Add person"));
    await user.click(button("Remove person 1"));
    screen.getByTestId<HTMLFormElement>("form").requestSubmit();
    await tick();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(screen.getByText("Nobody yet")).toBeInTheDocument();
  });

  it("puts an entry back when the list is shorter than its place", async () => {
    const { rerender } = setup();
    await user.click(button("Remove Ines"));
    await rerender({ people: [{ name: "Lena" }] });
    await user.click(button("Undo"));
    expect(value()).toBe("Lena,Ines");
  });

  it("focuses its own entries, not those of a repeater in an entry", async () => {
    setup({ nested: true });
    const name = (group: string) =>
      within(screen.getByRole("group", { name: group })).getByRole("textbox", {
        name: "Name",
      });
    await user.click(
      screen.getAllByRole("button", { name: "Remove phone 1" })[0],
    );
    await user.click(button("Remove Ines"));
    expect(screen.getAllByRole("button", { name: "Undo" })[1]).toHaveFocus();
    await user.click(button("Add another person"));
    expect(name("Person 3")).toHaveFocus();
  });

  it("removes nothing, and adds nothing, when the event is canceled", async () => {
    const onAdd = vi.fn((event: CustomEvent) => event.preventDefault());
    const onRemove = vi.fn((event: CustomEvent) => event.preventDefault());
    setup({ onAdd, onRemove });

    await user.click(button("Remove Tomasz"));
    await user.click(button("Add another person"));

    expect(value()).toBe("Lena,Tomasz,Ines");
    expect(onRemove.mock.calls[0][0].detail).toEqual({
      item: { name: "Tomasz" },
      index: 1,
    });
    expect(onAdd.mock.calls[0][0].detail).toEqual({
      item: { name: "" },
      index: 3,
    });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("disables the remove buttons at `min` and says why", async () => {
    setup({ config: { min: 2 } });
    const group = screen.getByRole("group", { name: "People" });
    expect(group).not.toHaveAccessibleDescription();
    await user.click(button("Remove Tomasz"));
    expect(button("Remove Lena")).toBeDisabled();
    expect(group).toHaveAccessibleDescription("At least 2 required.");
  });

  it("replaces the add button at `max`", async () => {
    setup({ config: { max: 4 } });
    await user.click(button("Add another person"));
    expect(
      screen.queryByRole("button", { name: "Add another person" }),
    ).toBeNull();
    expect(field("Person 4")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Person 4 added. That is the maximum of 4.",
    );
    expect(
      screen.getByRole("group", { name: "People" }),
    ).toHaveAccessibleDescription("That is the maximum of 4.");
  });

  it("keeps the values and errors of `createForm` with their entry", async () => {
    const { container } = render(FieldRepeaterForm);
    const fields = () =>
      screen
        .getAllByRole<HTMLInputElement>("textbox")
        .map((input) => [input.value, input.getAttribute("aria-invalid")]);
    container.querySelector("form")?.requestSubmit();
    await vi.waitFor(() =>
      expect(fields()).toEqual([
        ["a@x", null],
        ["", "true"],
        ["", "true"],
      ]),
    );

    await user.click(button("Remove person 1"));
    expect(fields()).toEqual([
      ["", "true"],
      ["", "true"],
    ]);

    await user.click(button("Undo"));
    await user.click(button("Remove person 3"));
    expect(fields()).toEqual([
      ["a@x", null],
      ["", "true"],
    ]);
  });
});
