import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ChangedField from "./ChangedField.test.svelte";

const undo = () => screen.queryByRole("button", { name: "Undo Name" });

describe("ChangedField", () => {
  it("shows the saved value only while the field is changed", async () => {
    render(ChangedField, { props: { value: "Billing Europe" } });
    expect(undo()).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox"), " 2");
    expect(screen.getByText("Was Billing Europe")).toBeInTheDocument();
    expect(undo()).toHaveTextContent("Undo");

    await user.type(screen.getByRole("textbox"), "{Backspace}{Backspace}");
    expect(screen.queryByText("Was Billing Europe")).not.toBeInTheDocument();
  });

  it("comes right after its field in the tab order", async () => {
    render(ChangedField);
    screen.getByRole("textbox").focus();
    await user.tab();
    expect(undo()).toHaveFocus();
  });

  it("puts the focus into the field after Undo", async () => {
    render(ChangedField);
    await user.click(undo() as HTMLElement);
    expect(screen.getByRole("textbox")).toHaveValue("Billing Europe");
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(undo()).not.toBeInTheDocument();
  });

  it("puts the focus on the radio that is checked after Undo", async () => {
    render(ChangedField, {
      props: { kind: "radio", value: "csv", saved: "pdf" },
    });
    await user.click(undo() as HTMLElement);
    expect(screen.getByRole("radio", { name: "PDF" })).toHaveFocus();
  });

  it("leaves the calendar closed after Undo of a date", async () => {
    render(ChangedField, {
      props: { kind: "date", value: "01/11/2027", saved: "01/04/2027" },
    });
    await user.click(undo() as HTMLElement);
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input).toHaveValue("01/04/2027");
    expect(input).toHaveFocus();
    const calendar = document.querySelector(".bx--date-picker__calendar--open");
    expect(calendar).toBeNull();

    await user.click(input);
    expect(
      document.querySelector(".bx--date-picker__calendar--open"),
    ).not.toBeNull();
  });

  it("opens no keyboard after a touch, but stays at the field", async () => {
    render(ChangedField);
    await user.pointer({ keys: "[TouchA]", target: undo() as HTMLElement });
    expect(screen.getByRole("textbox")).toHaveValue("Billing Europe");
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    expect(document.activeElement).toContainElement(
      screen.getByRole("textbox"),
    );
    expect(document.body).not.toHaveFocus();
  });

  it("puts the focus on a radio after a touch", async () => {
    render(ChangedField, {
      props: { kind: "radio", value: "csv", saved: "pdf" },
    });
    await user.pointer({ keys: "[TouchA]", target: undo() as HTMLElement });
    expect(screen.getByRole("radio", { name: "PDF" })).toHaveFocus();
  });

  it.each([
    ["an empty value", { savedText: "" }, "Was empty"],
    ["no value to show", { savedText: undefined }, "Changed"],
  ])("says so for %s", (_, config, text) => {
    render(ChangedField, { props: { config } });
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("gives its place to an error", () => {
    render(ChangedField, { props: { config: { invalid: true } } });
    expect(screen.queryByText("Was Billing Europe")).not.toBeInTheDocument();
    expect(undo()).not.toBeInTheDocument();
  });

  it("has no Undo for a read-only field", () => {
    render(ChangedField, { props: { config: { readonly: true } } });
    expect(screen.getByText("Was Billing Europe")).toBeInTheDocument();
    expect(undo()).not.toBeInTheDocument();
  });
});
