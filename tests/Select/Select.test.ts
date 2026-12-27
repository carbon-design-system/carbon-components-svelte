import { fireEvent, render, screen, within } from "@testing-library/svelte";
import type SelectComponent from "carbon-components-svelte/Select/Select.svelte";
import type SelectItemComponent from "carbon-components-svelte/Select/SelectItem.svelte";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import SelectFalsy from "./Select.falsy.test.svelte";
import SelectGroup from "./Select.group.test.svelte";
import SelectItemValues from "./Select.itemValues.test.svelte";
import SelectManyItems from "./Select.manyItems.test.svelte";
import Select from "./Select.test.svelte";
import SelectToggle from "./Select.toggle.test.svelte";

describe("Select", () => {
  // Items register in one batched flush on mount. A dropped or reordered
  // registration shows up as a late item coerced to a string.
  it("keeps a late item's numeric value after many items register at once", async () => {
    const onUpdate = vi.fn();
    render(SelectManyItems, { onUpdate });

    await user.selectOptions(screen.getByLabelText("Select label"), "39");

    expect(onUpdate).toHaveBeenCalledWith(39);
  });

  it.each([
    {
      title: "keeps another item selected",
      selected: "b",
      values: ["z", "b"],
      expected: "b",
    },
    {
      title: "follows a selected first item to its new value",
      selected: undefined,
      values: ["z", "b"],
      expected: "z",
    },
    {
      title: "keeps the value of a first item that moved down",
      selected: "a",
      values: ["z", "a", "b"],
      expected: "a",
    },
  ])(
    "$title when the first item's value changes",
    async ({ selected, values, expected }) => {
      const { rerender } = render(SelectItemValues, {
        props: { values: ["a", "b"], selected },
      });

      await rerender({ values: [...values] });

      await vi.waitFor(() => {
        expect(screen.getByTestId("selected")).toHaveTextContent(expected);
        expect(screen.getByLabelText("Select label")).toHaveValue(expected);
      });
    },
  );

  it("renders with default props", () => {
    render(Select);

    const label = screen.getByText("Select label");
    expect(label).toBeInTheDocument();
    expect(label).not.toHaveClass("bx--visually-hidden");

    const selectElement = screen.getByLabelText("Select label");
    expect(selectElement).not.toBeDisabled();
    expect(selectElement).not.toHaveAttribute("aria-invalid");
    const selectWrapper = selectElement.closest(".bx--select");
    expect(selectWrapper).not.toHaveClass("bx--select--invalid");
    expect(selectWrapper).not.toHaveClass("bx--select--warning");

    const options = within(selectElement).getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveValue("option-1");
    expect(options[0]).toHaveTextContent("Option 1");
  });

  it("renders with selected value", () => {
    render(Select, { selected: "option-2" });

    const selectElement = screen.getByLabelText("Select label");
    expect(selectElement).toHaveValue("option-2");
  });

  it("emits events", async () => {
    const onChange = vi.fn();
    const onInput = vi.fn();
    const onUpdate = vi.fn();
    render(Select, { onChange, onInput, onUpdate });

    const selectElement = screen.getByLabelText("Select label");
    await user.selectOptions(selectElement, "option-2");

    expect(onChange).toHaveBeenCalledOnce();
    expect(onInput).toHaveBeenCalledOnce();
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onUpdate).toHaveBeenCalledWith("option-2");
  });

  it("keeps its value when a script sets a value it doesn't list", async () => {
    const onUpdate = vi.fn();
    render(Select, { selected: "option-2", onUpdate });

    const selectElement = screen.getByLabelText("Select label");
    await fireEvent.change(selectElement, { target: { value: "option-9" } });

    expect(onUpdate).not.toHaveBeenCalled();
    expect(selectElement).toHaveValue("option-2");
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/issues/2871
  it("does not dispatch update event when toggled into view", async () => {
    const onUpdate = vi.fn();
    render(SelectToggle, { open: false, onUpdate });

    await user.click(screen.getByRole("button", { name: "toggle" }));

    expect(screen.getByLabelText("Toggled select")).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("renders disabled state", () => {
    render(Select, { disabled: true });
    const selectElement = screen.getByLabelText("Select label");
    expect(selectElement).toBeDisabled();
  });

  it("renders read-only state", () => {
    render(Select, { readonly: true });
    const selectElement = screen.getByLabelText("Select label");
    const selectWrapper = selectElement.closest(".bx--select");
    assert(selectWrapper);

    expect(selectWrapper).toHaveClass("bx--select--readonly");
    expect(selectElement).toHaveAttribute("aria-readonly", "true");
    expect(selectElement).not.toBeDisabled();
  });

  it("describes the field as read-only for screen readers that ignore aria-readonly", () => {
    const { container } = render(Select, { readonly: true });

    const selectElement = screen.getByLabelText("Select label");
    expect(selectElement).toHaveAttribute(
      "aria-describedby",
      "readonly-test-select",
    );

    const description = container.querySelector("#readonly-test-select");
    expect(description).toHaveTextContent("Read-only");
    expect(description).toHaveClass("bx--visually-hidden");
  });

  it("supports overriding the read-only assistive text", () => {
    const { container } = render(Select, {
      readonly: true,
      readonlyText: "Schreibgeschützt",
    });

    expect(container.querySelector("#readonly-test-select")).toHaveTextContent(
      "Schreibgeschützt",
    );
  });

  it("does not render a read-only description or aria-describedby when not readonly", () => {
    const { container } = render(Select);

    const selectElement = screen.getByLabelText("Select label");
    expect(selectElement).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector("#readonly-test-select")).toBeNull();
  });

  it.each([{ readonly: true }, { disabled: true }])(
    "hides the invalid and warning state when %o",
    (state) => {
      render(Select, { invalid: true, warn: true, ...state });
      const selectWrapper = screen
        .getByLabelText("Select label")
        .closest(".bx--select");
      assert(selectWrapper);

      expect(selectWrapper).not.toHaveClass("bx--select--invalid");
      expect(selectWrapper).not.toHaveClass("bx--select--warning");
      expect(
        selectWrapper.querySelector(".bx--select__invalid-icon"),
      ).toBeNull();
    },
  );

  it.each([
    { key: "ArrowDown" },
    { key: "ArrowUp" },
    { key: " " },
    { key: "Home" },
    { key: "End" },
    { key: "p" },
    { key: "P" },
    { key: "ArrowDown", altKey: true },
  ])("prevents %o keydown when read-only", async (init) => {
    render(Select, { readonly: true });
    const selectElement = screen.getByLabelText("Select label");

    expect(await fireEvent.keyDown(selectElement, init)).toBe(false);
  });

  it.each([
    { key: "Tab" },
    { key: "Tab", shiftKey: true },
    { key: "c", ctrlKey: true },
    { key: "c", metaKey: true },
  ])("does not prevent %o keydown when read-only", async (init) => {
    render(Select, { readonly: true });
    const selectElement = screen.getByLabelText("Select label");

    expect(await fireEvent.keyDown(selectElement, init)).toBe(true);
  });

  it("does not prevent typeahead when not read-only", async () => {
    render(Select);
    const selectElement = screen.getByLabelText("Select label");

    expect(await fireEvent.keyDown(selectElement, { key: "p" })).toBe(true);
  });

  it("prevents mousedown default and focuses when read-only", async () => {
    render(Select, { readonly: true });
    const selectElement = screen.getByLabelText("Select label");

    expect(await fireEvent.mouseDown(selectElement)).toBe(false);
    expect(selectElement).toHaveFocus();
  });

  it("does not prevent mousedown when not read-only", async () => {
    render(Select);
    const selectElement = screen.getByLabelText("Select label");

    expect(await fireEvent.mouseDown(selectElement)).toBe(true);
  });

  describe("inline variant", () => {
    it("describes the field as read-only", () => {
      const { container } = render(Select, { inline: true, readonly: true });

      expect(screen.getByLabelText("Select label")).toHaveAttribute(
        "aria-describedby",
        "readonly-test-select",
      );
      expect(
        container.querySelector("#readonly-test-select"),
      ).toHaveTextContent("Read-only");
    });

    it("prevents keydown and mousedown when read-only", async () => {
      render(Select, { inline: true, readonly: true });
      const selectElement = screen.getByLabelText("Select label");

      expect(await fireEvent.keyDown(selectElement, { key: "ArrowDown" })).toBe(
        false,
      );
      expect(await fireEvent.mouseDown(selectElement)).toBe(false);
    });

    it("marks the select invalid and describes it with the error", () => {
      render(Select, { inline: true, invalid: true, invalidText: "Bad" });

      const selectElement = screen.getByLabelText("Select label");
      expect(selectElement).toHaveAttribute("aria-invalid", "true");
      expect(selectElement).toHaveAttribute(
        "aria-describedby",
        "error-test-select",
      );
    });
  });

  it("renders no label when noLabel is set", () => {
    const { container } = render(Select, { noLabel: true });

    expect(container.querySelector("label")).toBeNull();
  });

  it.each([false, true])(
    "announces the invalid message (inline: %s)",
    (inline) => {
      render(Select, {
        inline,
        invalid: true,
        invalidText: "Invalid selection",
      });

      expect(screen.getByText("Invalid selection")).toHaveAttribute(
        "role",
        "alert",
      );
    },
  );

  it("renders invalid state", () => {
    render(Select, {
      invalid: true,
      invalidText: "Invalid selection",
    });

    const selectElement = screen.getByLabelText("Select label");
    const selectWrapper = selectElement.closest(".bx--select");
    assert(selectWrapper);

    expect(selectWrapper).toHaveClass("bx--select--invalid");
    expect(selectElement).toHaveAttribute("aria-invalid", "true");
  });

  it("renders warning state", () => {
    render(Select, {
      warn: true,
      warnText: "Warning message",
    });

    const selectElement = screen.getByLabelText("Select label");
    const selectWrapper = selectElement.closest(".bx--select");
    assert(selectWrapper);
    expect(selectWrapper).toHaveClass("bx--select--warning");
  });

  it("renders warning state for inline variant", () => {
    render(Select, {
      inline: true,
      warn: true,
      warnText: "Warning message",
    });

    const selectElement = screen.getByLabelText("Select label");
    const selectWrapper = selectElement.closest(".bx--select");
    assert(selectWrapper);
    expect(selectWrapper).toHaveClass("bx--select--warning");

    const warnElement = screen.getByText("Warning message");
    expect(warnElement).toHaveAttribute("id", "warn-test-select");
    expect(warnElement).toHaveClass("bx--form-requirement");

    const warningIcon = selectWrapper.querySelector(
      ".bx--select__invalid-icon--warning",
    );
    expect(warningIcon).toBeInTheDocument();
  });

  describe("aria-describedby", () => {
    it("prioritizes warning over helper text", () => {
      render(Select, {
        warn: true,
        warnText: "Warning message",
        helperText: "Helper text",
      });

      const selectElement = screen.getByLabelText("Select label");
      expect(selectElement).toHaveAttribute(
        "aria-describedby",
        "warn-test-select",
      );

      expect(screen.queryByText("Helper text")).not.toBeInTheDocument();
    });

    it("works correctly for inline variant with helper text", () => {
      render(Select, {
        inline: true,
        helperText: "Helper text",
      });

      const selectElement = screen.getByLabelText("Select label");
      expect(selectElement).toHaveAttribute(
        "aria-describedby",
        "helper-test-select",
      );

      const helperElement = screen.getByText("Helper text");
      expect(helperElement).toHaveAttribute("id", "helper-test-select");
    });
  });

  it("renders with SelectItemGroup", () => {
    render(SelectGroup);

    const optgroup = document.querySelector('optgroup[label="Category 1"]');
    const selectElement = optgroup?.closest("select");
    assert(selectElement);
    const optgroups = selectElement.querySelectorAll("optgroup");

    expect(optgroups).toHaveLength(2);
    expect(optgroups[0]).toHaveAttribute("label", "Category 1");
    expect(optgroups[1]).toHaveAttribute("label", "Category 2");

    const options = selectElement.querySelectorAll("option");
    expect(options).toHaveLength(5);
    expect(options[0]).toHaveAttribute("disabled");
    expect(options[0]).toHaveAttribute("hidden");
  });

  it("renders `text` instead of `value` if `text` is an empty string", () => {
    render(SelectFalsy);

    expect(screen.getByLabelText("Falsy text")).toHaveValue("-1");
    expect(screen.getByRole("option", { name: "" })).toBeInTheDocument();
  });

  it("renders value if `text` is undefined", () => {
    render(SelectFalsy);

    expect(screen.getByLabelText("Undefined text")).toHaveValue("2");
    expect(screen.getByRole("option", { name: "2" })).toBeInTheDocument();
  });

  // Regression test for https://github.com/carbon-design-system/carbon-components-svelte/issues/1977
  it("should not render label element when labelText is empty string", () => {
    const { container } = render(Select, { props: { labelText: "" } });
    expect(container.querySelector("label")).toBeNull();
  });
});

describe("Select Generics", () => {
  it("should enforce string | number constraint on generic type", () => {
    type StringLiteral = "option1" | "option2" | "option3";
    type ComponentType = SelectComponent<StringLiteral>;
    type Props = ComponentProps<ComponentType>;

    expectTypeOf<Props["selected"]>().toEqualTypeOf<
      StringLiteral | undefined
    >();

    type NumberLiteral = 1 | 2 | 3;
    type NumberComponentType = SelectComponent<NumberLiteral>;
    type NumberProps = ComponentProps<NumberComponentType>;
    expectTypeOf<NumberProps["selected"]>().toEqualTypeOf<
      NumberLiteral | undefined
    >();

    type BaseComponentType = SelectComponent<string | number>;
    type BaseProps = ComponentProps<BaseComponentType>;
    expectTypeOf<BaseProps["selected"]>().toEqualTypeOf<
      string | number | undefined
    >();
  });

  it("should type SelectItem value to match Select generic", () => {
    type CustomValue = "option1" | "option2" | "option3";

    type ComponentType = SelectItemComponent<CustomValue>;
    type Props = ComponentProps<ComponentType>;

    expectTypeOf<Props["value"]>().toEqualTypeOf<CustomValue | undefined>();
  });

  it("should default SelectItem to string | number when generic is not specified", () => {
    type ComponentType = SelectItemComponent;
    type Props = ComponentProps<ComponentType>;

    expectTypeOf<Props["value"]>().toEqualTypeOf<string | number | undefined>();
  });
});
