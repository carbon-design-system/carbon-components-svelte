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

  it.each(["stack", "row"] as const)(
    "has no buttons and no limits when read-only, in a %s",
    (layout) => {
      setup({ config: { readonly: true, layout, min: 3, max: 3 } });
      expect(field("Lena")).toBeEnabled();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByText(/required|maximum/)).toBeNull();
    },
  );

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

  describe("collapsible", () => {
    const header = (name: string) =>
      screen.getByRole("button", { name: new RegExp(`^${name}`) });
    const isOpen = (name: string) =>
      header(name).getAttribute("aria-expanded") === "true";
    const open = (props: Record<string, unknown> = {}, config = {}) =>
      setup({ ...props, config: { collapsible: true, ...config } });

    it("opens and closes an entry with a click, Enter and Space", async () => {
      open({}, { detailOf: ({ name }: { name: string }) => `${name}@x` });
      expect(header("Tomasz")).toHaveAccessibleName("Tomasz Tomasz@x");
      await user.click(header("Tomasz"));
      expect(header("Tomasz")).toHaveAccessibleName("Tomasz");
      expect(isOpen("Tomasz")).toBe(true);
      expect(isOpen("Lena")).toBe(false);
      expect(field("Tomasz").closest("[hidden]")).toBeNull();

      await user.keyboard("{Enter}");
      expect(isOpen("Tomasz")).toBe(false);
      await user.keyboard(" ");
      expect(isOpen("Tomasz")).toBe(true);
    });

    it("starts closed, except an only entry", async () => {
      const { rerender } = open({ people: [{ name: "Lena" }] });
      expect(isOpen("Lena")).toBe(true);
      await rerender({ people: [{ name: "Lena" }, { name: "Tomasz" }] });
      expect(isOpen("Tomasz")).toBe(false);
    });

    it("opens a new entry and leaves the others", async () => {
      open();
      await user.click(button("Add another person"));
      expect(field("Person 4")).toHaveFocus();
      expect(isOpen("Person 4")).toBe(true);
      expect(isOpen("Lena")).toBe(false);
    });

    it.each([
      ["Tomasz", false],
      ["Ines", true],
    ])(
      "puts %s back as it was, with focus on its header",
      async (name, wasOpen) => {
        open();
        await user.click(header("Ines"));
        await user.click(button(`Remove ${name}`));
        await user.click(button("Undo"));
        expect(isOpen(name)).toBe(wasOpen);
        expect(header(name)).toHaveFocus();
      },
    );

    it("still opens in a disabled repeater", async () => {
      open({}, { disabled: true });
      // jsdom's `click()` takes all in a disabled fieldset as disabled.
      header("Tomasz").dispatchEvent(new MouseEvent("click"));
      await tick();
      expect(isOpen("Tomasz")).toBe(true);
      expect(field("Tomasz")).toBeDisabled();
      expect(button("Remove Tomasz")).toBeDisabled();
    });

    it("has no effect on a row", () => {
      open({}, { layout: "row" });
      expect(screen.queryByRole("button", { name: /^Lena/ })).toBeNull();
      expect(field("Lena").closest("[hidden]")).toBeNull();
    });

    it("stays plain when a closed entry in it opens", async () => {
      const { container } = setup({
        people: [{ name: "Lena" }],
        nested: "collapsible",
      });
      expect(isOpen("Phone 1")).toBe(false);
      container
        .querySelector("[hidden]")
        ?.dispatchEvent(new Event("beforematch", { bubbles: true }));
      await tick();
      expect(isOpen("Phone 1")).toBe(true);
      expect(screen.queryByRole("button", { name: /^Lena/ })).toBeNull();
    });

    it("opens for errors, and again for the focus after the next submit", async () => {
      const { container } = render(FieldRepeaterForm, {
        props: { collapsible: true },
      });
      const submit = () => container.querySelector("form")?.requestSubmit();
      expect(isOpen("Person 2")).toBe(false);
      submit();
      await vi.waitFor(() => expect(field("Person 2")).toHaveFocus());
      expect(isOpen("Person 1")).toBe(false);
      expect(header("Person 2")).toHaveAccessibleName("Person 2 1 error");
      expect(isOpen("Person 3")).toBe(true);

      await user.click(header("Person 2"));
      expect(isOpen("Person 2")).toBe(false);
      expect(header("Person 2")).toHaveAccessibleName("Person 2 1 error");
      submit();
      await vi.waitFor(() => expect(field("Person 2")).toHaveFocus());
      expect(isOpen("Person 2")).toBe(true);

      await user.type(field("Person 2"), "b@x");
      expect(header("Person 2")).toHaveAccessibleName("Person 2");
      expect(isOpen("Person 2")).toBe(true);
    });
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
