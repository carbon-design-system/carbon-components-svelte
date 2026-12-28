import { render, screen, within } from "@testing-library/svelte";
import type { ConditionGroup } from "carbon-components-svelte/ConditionBuilder/condition-model";
import { user } from "../utils/user";
import ConditionBuilder from "./ConditionBuilder.test.svelte";

function setup(props: Record<string, unknown> = {}) {
  const onChange = vi.fn<(value: ConditionGroup) => void>();
  render(ConditionBuilder, { props: { onChange, ...props } });
  return { onChange, last: () => onChange.mock.lastCall?.[0] };
}

const line = (name: string) => screen.getByRole("group", { name });
const add = (name: string) => screen.getAllByRole("button", { name });

async function choose(within_: HTMLElement, field: string, option: string) {
  // A list for several items loads after the first render.
  await user.click(
    await within(within_).findByRole("combobox", { name: field }),
  );
  await user.click(screen.getByRole("option", { name: option }));
}

describe("ConditionBuilder", () => {
  it("names each line by its words", () => {
    setup();
    line("Hold a payment with");
    line("Amount at least €3,000");
    line("Known for at most 2 days");
    line("Group, any of these");
    line("Name check is Close match or No match");
  });

  it("tells the note where its condition stands", () => {
    setup();
    expect(line("Device is New")).toHaveTextContent("device at 2,1");
  });

  it("changes a condition without touching the value it was given", async () => {
    const value: ConditionGroup = {
      match: "all",
      items: [{ field: "amount", operator: "gte", value: 3000 }],
    };
    const { last } = setup({ value });
    const input = screen.getByRole("textbox", { name: /Value/ });
    await user.clear(input);
    await user.type(input, "4500");
    await user.tab();
    expect(last()?.items).toEqual([
      { field: "amount", operator: "gte", value: 4500 },
    ]);
    expect(value.items).toEqual([
      { field: "amount", operator: "gte", value: 3000 },
    ]);
    line("Amount at least €4,500");
  });

  it("starts comparison and value over with another field", async () => {
    const { last } = setup();
    await choose(line("Known for at most 2 days"), "Field", "Account opened");
    expect(last()?.items[1]).toEqual({
      field: "opened",
      operator: "gte",
      value: "",
    });
    line("Account opened on or after (no value)");
  });

  it("changes a list and the way a group joins", async () => {
    const { last } = setup();
    await choose(
      line("Name check is Close match or No match"),
      "Value",
      "Match",
    );
    expect(last()?.items[2]).toMatchObject({
      items: [{ value: ["Match", "Close match", "No match"] }, {}],
    });
    await choose(
      line("Group, any of these"),
      "Conditions that have to hold",
      "all of these",
    );
    expect(last()?.items[2]).toMatchObject({ match: "all" });
  });

  it("moves focus to the next line, else to the button that adds one", async () => {
    setup();
    screen.getByRole("button", { name: "Remove Amount" }).focus();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("button", { name: "Remove Known for" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("button", { name: "Remove Name check" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Remove Device" })).toHaveFocus();
    // The group goes with its last line.
    await user.keyboard("{Enter}");
    expect(add("Add condition")).toHaveLength(1);
    expect(add("Add condition")[0]).toHaveFocus();
  });

  it("stays in the group after its last line but one", async () => {
    setup();
    screen.getByRole("button", { name: "Remove Device" }).focus();
    await user.keyboard("{Enter}");
    expect(add("Add condition")[0]).toHaveFocus();
  });

  it("goes to a new line only from the keyboard", async () => {
    const { last } = setup();
    const [, button] = add("Add condition");
    button.focus();
    await user.keyboard("{Enter}");
    expect(
      within(line("Name check is (no value)")).getByRole("combobox", {
        name: "Field",
      }),
    ).toHaveFocus();
    await user.click(add("Add group")[0]);
    expect(add("Add group")[0]).toHaveFocus();
    expect(last()?.items[4]).toEqual({
      match: "any",
      items: [{ field: "device", operator: "in", value: [] }],
    });
  });

  it("stops at maxDepth", () => {
    setup({ props: { maxDepth: 1 } });
    expect(screen.queryByRole("button", { name: "Add group" })).toBeNull();
  });

  it("has nothing to change when it is read-only", () => {
    setup({ props: { readonly: true } });
    expect(screen.queryByRole("button", { name: /^(Add|Remove)/ })).toBeNull();
    for (const field of screen.getAllByRole("combobox")) {
      expect(field).toHaveAttribute("aria-readonly", "true");
    }
  });

  it("shows a condition on a field that is gone", () => {
    setup({
      value: {
        match: "all",
        items: [{ field: "branch", operator: "in", value: ["Bonn"] }],
      },
    });
    expect(line("branch is Bonn")).toHaveTextContent("Bonn");
  });

  it("keeps the fields of a FluidForm out", async () => {
    const { default: InFluidForm } =
      await import("./ConditionBuilderFluidForm.test.svelte");
    const { container } = render(InFluidForm);
    expect(container.querySelector(".bx--list-box__wrapper--fluid")).toBeNull();
  });
});
