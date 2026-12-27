import { render, screen } from "@testing-library/svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import TextInput from "./TextInput.required.test.svelte";

describe("TextInput required", () => {
  it("shows the invalid state instead of the browser bubble", async () => {
    render(TextInput);
    const input = screen.getByRole("textbox");
    let cancelled = false;
    input.addEventListener("invalid", (e) => {
      cancelled = e.defaultPrevented;
    });

    expect(await attemptSubmit()).toBe(false);

    expect(cancelled).toBe(true);
    expect(input).toBeRequired();
    expect(screen.getByText("Enter a value")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
  });

  it("clears the state on typing and on form reset", async () => {
    render(TextInput);
    await attemptSubmit();

    await user.type(screen.getByRole("textbox"), "a");
    expect(screen.queryByText("Enter a value")).toBeNull();

    await user.clear(screen.getByRole("textbox"));
    await attemptSubmit();
    await resetForm();
    expect(screen.queryByText("Enter a value")).toBeNull();
  });

  it("prefers the consumer's own invalid text", async () => {
    render(TextInput, { props: { invalid: true, invalidText: "Taken" } });
    await attemptSubmit();

    expect(screen.getByText("Taken")).toBeInTheDocument();
    expect(screen.queryByText("Enter a value")).toBeNull();
  });
});
