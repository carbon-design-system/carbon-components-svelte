import { render, screen } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { focusField } from "carbon-components-svelte/ErrorSummary/focus-field.js";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { getForm } from "../utils/get-form";
import { describeRequiredGroup } from "../utils/required-group";
import StarRating from "./StarRatingRequired.test.svelte";

describeRequiredGroup(
  "StarRating",
  () => render(StarRating),
  "Select a rating",
);

describe("StarRating required", () => {
  it("shows a custom requiredInvalidText", async () => {
    render(StarRating, { requiredInvalidText: "Rate your stay" });
    await attemptSubmit();
    await tick();
    expect(screen.getByText("Rate your stay")).toBeInTheDocument();
  });
});

describe("StarRating id", () => {
  it("lets ErrorSummary list and focus the rating by its id", async () => {
    render(StarRating, {
      id: "stay-rating",
      required: false,
      invalid: true,
      invalidText: "Rate your stay",
    });
    await tick();

    const [error] = collectFormErrors(getForm());
    expect(error?.message).toBe("Rate your stay");
    assert(error);
    expect(document.getElementById("stay-rating")).toContainElement(
      document.getElementById(error.fieldId),
    );
    expect(focusField("stay-rating")).toBe(screen.getAllByRole("radio")[0]);
  });
});
