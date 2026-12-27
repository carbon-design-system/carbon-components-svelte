import { render, screen } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { focusField } from "carbon-components-svelte/ErrorSummary/focus-field.js";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { getForm } from "../utils/get-form";
import { describeRequiredGroup } from "../utils/required-group";
import SurveyScale from "./SurveyScale.test.svelte";

describeRequiredGroup(
  "SurveyScale",
  () => render(SurveyScale, { preset: "nps", required: true }),
  "Select an option",
);

describe("SurveyScale required", () => {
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
