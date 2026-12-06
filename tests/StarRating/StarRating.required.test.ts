import { render, screen } from "@testing-library/svelte";
import { collectFormErrors } from "carbon-components-svelte/ErrorSummary/collect-form-errors.js";
import { focusField } from "carbon-components-svelte/ErrorSummary/focus-field.js";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { flushFormReset } from "../utils/flush-form-reset";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import StarRating from "./StarRatingRequired.test.svelte";

describe("StarRating required", () => {
  it("shows the rating's invalid state instead of the browser bubble", async () => {
    render(StarRating);
    const invalidEvents: Event[] = [];
    getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(invalidEvents.length).toBeGreaterThan(0);
    expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
    expect(screen.getByText("Select a rating")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("clears the state on a rating and on form reset", async () => {
    render(StarRating);
    await attemptSubmit();
    await tick();

    await user.click(screen.getAllByRole("radio")[3]);
    expect(screen.queryByText("Select a rating")).toBeNull();

    getForm().reset();
    await flushFormReset();
    await attemptSubmit();
    await tick();
    expect(screen.getByText("Select a rating")).toBeInTheDocument();

    getForm().reset();
    await flushFormReset();
    expect(screen.queryByText("Select a rating")).toBeNull();
  });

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
