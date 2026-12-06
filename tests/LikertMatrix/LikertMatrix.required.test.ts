import { render, screen, within } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { focusField } from "carbon-components-svelte/ErrorSummary/focus-field.js";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { flushFormReset } from "../utils/flush-form-reset";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import LikertMatrix from "./LikertMatrix.test.svelte";

const QUICK = "Creating my account was quick.";
const TEAM = "Inviting my team was easy.";
const MESSAGE = "Select an option for each statement";

const row = (statement: string) =>
  screen.getByRole("radiogroup", { name: statement });

describe("LikertMatrix required", () => {
  it("shows the matrix's invalid state instead of the browser bubble", async () => {
    render(LikertMatrix, { required: true });
    const invalidEvents: Event[] = [];
    getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(invalidEvents.length).toBeGreaterThan(0);
    expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Setting up" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(within(row(QUICK)).getAllByRole("radio")[0]).toHaveFocus();
  });

  it("marks only the unanswered statements, and clears once all are answered", async () => {
    render(LikertMatrix, { required: true });
    await user.click(within(row(QUICK)).getByRole("radio", { name: "Agree" }));
    await attemptSubmit();
    await tick();

    expect(row(QUICK)).not.toHaveAttribute("aria-invalid");
    expect(row(TEAM)).toHaveAttribute("aria-invalid", "true");
    expect(within(row(TEAM)).getAllByRole("radio")[0]).toHaveFocus();

    await user.click(within(row(TEAM)).getByRole("radio", { name: "Agree" }));
    expect(row(TEAM)).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("clears the state on form reset", async () => {
    render(LikertMatrix, { required: true });
    await attemptSubmit();
    await tick();
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();

    getForm().reset();
    await flushFormReset();
    expect(screen.queryByText(MESSAGE)).toBeNull();
    expect(row(QUICK)).not.toHaveAttribute("aria-invalid");
  });
});

describe("LikertMatrix id", () => {
  it("lets ErrorSummary list and focus the matrix by its id", async () => {
    render(LikertMatrix, {
      id: "onboarding",
      invalid: true,
      invalidText: "Answer every statement",
    });
    await tick();

    const [error] = collectFormErrors(getForm());
    expect(error?.message).toBe("Answer every statement");
    assert(error);
    expect(document.getElementById("onboarding")).toContainElement(
      document.getElementById(error.fieldId),
    );
    expect(focusField("onboarding")).toBe(
      within(row(QUICK)).getAllByRole("radio")[0],
    );
  });
});
