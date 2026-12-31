import { render, screen } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { attemptSubmit } from "../utils/attempt-submit";
import { flushFormReset } from "../utils/flush-form-reset";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import RequiredFields from "./RequiredFields.test.svelte";

const errors = () =>
  collectFormErrors(getForm()).map(({ fieldId, message }) => [
    fieldId,
    message,
  ]);

const ALL = [
  ["port", "Enter a number"],
  ["key", "Enter a value"],
  ["why", "Enter a value"],
  ["rule", "Enter a value"],
  ["time", "Enter a time"],
  ["hosts", "Add at least one tag"],
];

describe("required fields", () => {
  it.each([
    ["default", {}],
    ["fluid", { fluid: true }],
    ["number formatted as text", { locale: "en-US" }],
  ])("shows every empty field's error on submit (%s)", async (_, props) => {
    render(RequiredFields, { props });

    expect(await attemptSubmit()).toBe(false);

    expect(errors()).toEqual(ALL);
    expect(screen.getByLabelText("Port")).toHaveFocus();
  });

  it("clears each error once its field has a value", async () => {
    render(RequiredFields);
    await attemptSubmit();

    await user.type(screen.getByLabelText("Port"), "0");
    expect(errors()).toEqual(ALL.slice(1));
    await user.type(screen.getByLabelText("API key"), "a");
    expect(errors()).toEqual(ALL.slice(2));
    await user.type(screen.getByLabelText("Purpose"), "a");
    expect(errors()).toEqual(ALL.slice(3));
    await user.type(screen.getByLabelText("Rule"), "a");
    expect(errors()).toEqual(ALL.slice(4));
    await user.type(screen.getByLabelText("Start time"), "9:30");
    expect(errors()).toEqual(ALL.slice(5));

    // Text that isn't a tag yet isn't submitted, so it still blocks.
    await user.type(screen.getByLabelText("Hosts"), "a");
    expect(await attemptSubmit()).toBe(false);
    expect(errors()).toEqual(ALL.slice(5));
    await user.type(screen.getByLabelText("Hosts"), "{Enter}");
    expect(errors()).toEqual([]);
    expect(await attemptSubmit()).toBe(true);
  });

  it("clears the errors when the form resets", async () => {
    render(RequiredFields);
    await attemptSubmit();
    expect(errors()).toEqual(ALL);

    getForm().reset();
    await flushFormReset();

    expect(errors()).toEqual([]);
  });
});
