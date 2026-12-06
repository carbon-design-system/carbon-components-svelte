import { render, screen } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { focusField } from "carbon-components-svelte/ErrorSummary/focus-field.js";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { flushFormReset } from "../utils/flush-form-reset";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import SurveyScale from "./SurveyScale.test.svelte";

describe("SurveyScale required", () => {
  it("shows the scale's invalid state instead of the browser bubble", async () => {
    render(SurveyScale, { preset: "nps", required: true });
    const invalidEvents: Event[] = [];
    getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(invalidEvents.length).toBeGreaterThan(0);
    expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
    expect(screen.getByText("Select an option")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getAllByRole("radio")[0]).toHaveFocus();
  });

  it("clears the state on an answer and on form reset", async () => {
    render(SurveyScale, { preset: "nps", required: true });
    await attemptSubmit();
    await tick();

    await user.click(screen.getAllByRole("radio")[3]);
    expect(screen.queryByText("Select an option")).toBeNull();

    getForm().reset();
    await flushFormReset();
    await attemptSubmit();
    await tick();
    expect(screen.getByText("Select an option")).toBeInTheDocument();

    getForm().reset();
    await flushFormReset();
    expect(screen.queryByText("Select an option")).toBeNull();
  });

  it("shows a custom requiredInvalidText", async () => {
    render(SurveyScale, {
      preset: "csat",
      required: true,
      requiredInvalidText: "Rate your visit",
    });
    await attemptSubmit();
    await tick();
    expect(screen.getByText("Rate your visit")).toBeInTheDocument();
  });
});

describe("SurveyScale id", () => {
  it("lets ErrorSummary list and focus the scale by its id", async () => {
    render(SurveyScale, {
      preset: "csat",
      id: "csat",
      invalid: true,
      invalidText: "Choose a rating",
    });
    await tick();

    const [error] = collectFormErrors(getForm());
    expect(error?.message).toBe("Choose a rating");
    assert(error);
    expect(document.getElementById("csat")).toContainElement(
      document.getElementById(error.fieldId),
    );
    expect(focusField("csat")).toBe(screen.getAllByRole("radio")[0]);
  });
});
