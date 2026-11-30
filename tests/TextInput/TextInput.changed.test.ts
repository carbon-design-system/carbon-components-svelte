import { render, screen } from "@testing-library/svelte";
import { activeTooltip } from "../../src/utils/tooltip-group.js";
import { openTooltips } from "../utils/open-tooltips";
import { user } from "../utils/user";
import TextInputChanged from "./TextInput.changed.test.svelte";

const box = (container: HTMLElement) =>
  container.querySelector(".bx--text-input__field-wrapper");

describe("TextInput changed", () => {
  afterEach(() => {
    activeTooltip.set(null);
  });

  it("marks the box and reads the original after the helper text", () => {
    const { container } = render(TextInputChanged, {
      props: { helperText: "Where the account is billed" },
    });
    expect(box(container)).toHaveClass("bx--field--changed");
    const input = screen.getByRole("textbox", { name: "City" });
    expect(input).toHaveAttribute(
      "aria-describedby",
      "helper-city changed-city",
    );
    expect(input).toHaveAccessibleDescription(
      "Where the account is billed Changed. Original: Austin",
    );
  });

  it("reads the change before a warning", () => {
    render(TextInputChanged, { props: { warn: true } });
    expect(screen.getByRole("textbox")).toHaveAttribute(
      "aria-describedby",
      "changed-city warn-city",
    );
  });

  it("isn't marked while disabled, or when not changed", async () => {
    const { container, rerender } = render(TextInputChanged, {
      props: { disabled: true },
    });
    expect(box(container)).not.toHaveClass("bx--field--changed");
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");

    await rerender({ disabled: false, changed: false });
    expect(box(container)).not.toHaveClass("bx--field--changed");
    expect(container.querySelector("#changed-city")).toBeNull();
  });

  it("takes a changedText function", () => {
    render(TextInputChanged, {
      props: { changedText: (original) => `Was ${original}` },
    });
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
      "Was Austin",
    );
  });

  it("shows the original in a tooltip on focus, with no new tab stop", async () => {
    render(TextInputChanged);
    expect(openTooltips()).toHaveLength(0);
    await user.tab();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(openTooltips()).toHaveLength(1);
    expect(openTooltips()[0]).toHaveTextContent("Changed. Original: Austin");

    await user.keyboard("{Escape}");
    expect(openTooltips()).toHaveLength(0);
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});
