import { fireEvent, render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import MixedFields from "./MixedFields.test.svelte";

type Props = ComponentProps<MixedFields>;

const KINDS = ["number", "text", "select", "dropdown", "combobox"] as const;
const LISTS = ["dropdown", "combobox"] as const;
const PAGE_KEYS = [
  { key: "{ArrowUp}", by: 1 },
  { key: "{ArrowDown}", by: -1 },
  { key: "{PageUp}", by: 10 },
  { key: "{PageDown}", by: -10 },
];

function setup(props: Partial<Props> & Pick<Props, "kind">) {
  const onEvent = vi.fn();
  const onSubmit = vi.fn();
  const { rerender } = render(MixedFields, { onEvent, onSubmit, ...props });
  return { onEvent, onSubmit, rerender };
}

function field(kind: Props["kind"]) {
  if (kind === "number") return screen.getByRole("spinbutton");
  if (kind === "text") return screen.getByRole("textbox");
  return screen.getByRole("combobox");
}

/** The text a person reads in the field. */
function shown(kind: Props["kind"]) {
  const element = field(kind);
  if (element instanceof HTMLInputElement)
    return element.value || element.placeholder;
  if (element instanceof HTMLSelectElement)
    return element.selectedOptions[0]?.text;
  return element.querySelector(".bx--list-box__label")?.textContent?.trim();
}

const press = (key: string) => user.keyboard(key);

describe("mixed fields", () => {
  it.each(KINDS)("%s: submits nothing and isn't required", async (kind) => {
    const { onSubmit, onEvent } = setup({
      kind,
      fieldProps: { required: true },
    });
    expect(shown(kind)).toBe("Mixed");

    await user.click(field(kind));
    await press("{Escape}");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith([]);
    expect(onEvent).not.toHaveBeenCalled();
    expect(shown(kind)).toBe("Mixed");
  });

  it.each(KINDS)("%s: stays mixed when the form resets", async (kind) => {
    setup({ kind });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await new Promise((resolve) => setTimeout(resolve));
    expect(shown(kind)).toBe("Mixed");
  });

  it.each(KINDS)("%s: shows the value once it isn't mixed", async (kind) => {
    const { rerender, onEvent, onSubmit } = setup({ kind });
    await rerender({ kind, mixed: false, onEvent, onSubmit });
    expect(shown(kind)).toBe(
      { number: "3", text: "a" }[kind as string] ?? "Amber",
    );
    expect(onEvent).not.toHaveBeenCalled();
  });

  it.each(LISTS)("%s: takes the item it already has by click", async (kind) => {
    const { onEvent } = setup({ kind });
    await user.click(field(kind));
    for (const option of screen.getAllByRole("option"))
      expect(option).toHaveAttribute("aria-selected", "false");

    await user.click(screen.getByRole("option", { name: "Amber" }));

    expect(onEvent.mock.calls).toEqual([["select", "a"]]);
    expect(shown(kind)).toBe("Amber");
  });

  it.each(LISTS)("%s: takes the item it already has by Enter", async (kind) => {
    const { onEvent } = setup({ kind });
    field(kind).focus();
    await press("{ArrowDown}");
    await tick();
    await press("{Enter}");
    expect(onEvent.mock.calls).toEqual([["select", "a"]]);
    expect(shown(kind)).toBe("Amber");
  });

  it("select: takes the option it already has", async () => {
    const { onEvent } = setup({ kind: "select" });
    await user.selectOptions(field("select"), "a");
    expect(onEvent.mock.calls).toEqual([["update", "a"]]);
    expect(shown("select")).toBe("Amber");
  });

  it.each(["select", ...LISTS] as const)(
    "%s: is mixed again when the page keeps it",
    async (kind) => {
      const { onEvent } = setup({ kind, isApplied: false });
      if (kind === "select") await user.selectOptions(field(kind), "b");
      else {
        await user.click(field(kind));
        await user.click(screen.getByRole("option", { name: "Blue" }));
      }
      await tick();
      expect(onEvent).toHaveBeenCalledTimes(1);
      expect(shown(kind)).toBe("Mixed");
    },
  );

  it.each(["text", "number"] as const)(
    "%s: shows typed text until `change`",
    async (kind) => {
      const { onEvent } = setup({ kind, isApplied: false });
      await user.type(field(kind), "7");
      expect(shown(kind)).toBe("7");
      await user.tab();
      await tick();
      const value = kind === "number" ? 7 : "7";
      expect(onEvent.mock.calls).toEqual([
        ["input", value],
        ["change", value],
      ]);
      expect(shown(kind)).toBe("Mixed");
    },
  );

  it.each(["text", "number"] as const)(
    "%s: keeps its value when typed text is deleted",
    async (kind) => {
      const { onEvent, rerender } = setup({ kind });
      await user.type(field(kind), "7{Backspace}");
      await user.tab();
      await rerender({ kind, mixed: false, onEvent });
      expect(shown(kind)).toBe(kind === "number" ? "3" : "a");
    },
  );

  it("combobox: changes nothing when left without a choice", async () => {
    const { onEvent } = setup({ kind: "combobox" });
    await user.type(field("combobox"), "xyz");
    expect(
      screen.queryByRole("button", { name: /clear/i }),
    ).not.toBeInTheDocument();
    await user.tab();
    await tick();
    expect(shown("combobox")).toBe("Mixed");
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("combobox: doesn't report the item of another selection", async () => {
    const { onEvent, rerender } = setup({ kind: "combobox", mixed: false });
    await rerender({ kind: "combobox", mixed: true, value: "b", onEvent });
    expect(shown("combobox")).toBe("Mixed");
    expect(onEvent).not.toHaveBeenCalled();
  });

  it.each(PAGE_KEYS)("number: $key adjusts by $by", async ({ key, by }) => {
    const { onEvent } = setup({ kind: "number" });
    field("number").focus();
    await press(key);
    expect(onEvent.mock.calls).toEqual([["adjust", { by, done: true }]]);
    expect(shown("number")).toBe("Mixed");
  });

  it("number: the steppers adjust without float noise", async () => {
    const { onEvent } = setup({ kind: "number", fieldProps: { step: 0.1 } });
    field("number").focus();
    await press("{PageUp}");
    await user.click(screen.getByRole("button", { name: "Decrement number" }));
    expect(onEvent.mock.calls).toEqual([
      ["adjust", { by: 1, done: true }],
      ["adjust", { by: -0.1, done: true }],
    ]);
  });

  it.each([
    { props: {}, calls: [["adjust", { by: 1, done: true }]] },
    { props: { disableWheel: true }, calls: [] },
    { props: { readonly: true }, calls: [] },
  ])("number: the wheel with $props", async ({ props, calls }) => {
    const { onEvent } = setup({ kind: "number", fieldProps: props });
    const input = screen.getByLabelText("Field");
    input.focus();
    await fireEvent.wheel(input, { deltaY: -4 });
    expect(onEvent.mock.calls).toEqual(calls);
  });

  it("number: a drag that began mixed adjusts until its release", async () => {
    const { onEvent, rerender } = setup({
      kind: "number",
      fieldProps: { scrubbable: true, step: 0.1 },
    });
    const label = screen.getByText("Field");
    const pointer = { pointerId: 1, isPrimary: true, button: 0 };
    await fireEvent.pointerDown(label, { ...pointer, clientX: 0 });
    await fireEvent.pointerMove(label, { ...pointer, clientX: 12 });
    await rerender({
      kind: "number",
      mixed: false,
      fieldProps: { scrubbable: true, step: 0.1 },
      onEvent,
    });
    await fireEvent.pointerMove(label, { ...pointer, clientX: 4 });
    await fireEvent.pointerUp(label, { ...pointer, clientX: 4 });
    expect(onEvent.mock.calls).toEqual([
      ["adjust", { by: 0.3, done: false }],
      ["adjust", { by: -0.2, done: false }],
      ["adjust", { by: 0, done: true }],
    ]);
  });
});
