import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import StepperVertical from "./StepperVertical.test.svelte";

const FULL = { name: "Kattegat", account: "4417", user: "Elsa" };

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const heading = (step: string) =>
  screen.getByRole("heading", { name: `${step} step` });
/** A step of the list. */
const step = (name: string) => button(new RegExp(`^${name}`));

describe("Stepper vertical", () => {
  it("continues with Enter, without sending the form or its action", async () => {
    const send = vi.fn();
    const { component } = render(StepperVertical, {
      initialValues: FULL,
      send,
    });

    await user.type(screen.getByLabelText("Name"), "{Enter}");

    await vi.waitFor(() => expect(heading("Account")).toHaveFocus());
    expect(component.currentIndex).toBe(1);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ["nextDisabled", { nextDisabled: true }],
    ["a check runs", { validate: () => new Promise<boolean>(() => {}) }],
  ])("ignores Enter while %s", async (_case, props) => {
    const { component } = render(StepperVertical, props);

    await user.type(screen.getByLabelText("Name"), "{Enter}");
    await user.type(screen.getByLabelText("Name"), "{Enter}");

    expect(component.changes).toEqual([]);
  });

  it("focuses the panel when a field stands before the heading", async () => {
    render(StepperVertical, { initialValues: FULL, beforeHeading: true });

    await user.click(button("Continue"));

    await vi.waitFor(() =>
      expect(screen.getByRole("group", { name: "Account" })).toHaveFocus(),
    );
  });

  it("opens the steps up to the furthest, without a check, and keeps Back before the last one was reached", async () => {
    const { component } = render(StepperVertical, {
      initialValues: { ...FULL, user: "" },
      currentIndex: 2,
    });
    expect(step("Check")).toBeDisabled();

    await user.click(step("Account"));
    expect(heading("Account")).toHaveFocus();
    expect(component.reachedIndex).toBe(2);
    expect(button("Back")).toBeEnabled();

    await user.click(button("Continue"));
    await vi.waitFor(() => expect(component.currentIndex).toBe(2));
  });

  it("leads back to the last step from a change", async () => {
    const { component } = render(StepperVertical, {
      initialValues: FULL,
      currentIndex: 3,
    });

    await user.click(button("Change name"));
    expect(heading("Company")).toHaveFocus();
    await user.click(button("Save and return"));
    await vi.waitFor(() => expect(component.currentIndex).toBe(3));

    await user.click(step("Account"));
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await user.click(button("Save and return"));
    await vi.waitFor(() => expect(component.currentIndex).toBe(3));
    expect(button("Back")).toBeEnabled();
  });

  it("keeps Back after a click on the step that is open", async () => {
    render(StepperVertical, { initialValues: FULL, currentIndex: 3 });

    await user.click(step("Check"));

    expect(button("Back")).toBeEnabled();
  });

  it("opens the first step with an error when `validate` refuses the last one", async () => {
    const send = vi.fn();
    const { component } = render(StepperVertical, {
      initialValues: { ...FULL, account: "", user: "" },
      currentIndex: 3,
      send,
    });

    await user.click(button("Open"));

    await vi.waitFor(() =>
      expect(screen.getByLabelText("Account number")).toHaveFocus(),
    );
    expect(step("Account")).toHaveAccessibleName(/invalid/);
    expect(button("Save and return")).toBeEnabled();

    await user.type(screen.getByLabelText("Account number"), "4417{Enter}");
    await vi.waitFor(() => expect(component.currentIndex).toBe(3));
    expect(send).not.toHaveBeenCalled();
  });

  it("opens the step with an error when the server refuses it", async () => {
    render(StepperVertical, {
      initialValues: FULL,
      currentIndex: 3,
      send: () => ({ errors: { account: "Taken." } }),
    });

    await user.click(button("Open"));

    await vi.waitFor(() =>
      expect(screen.getByLabelText("Account number")).toHaveFocus(),
    );
    expect(
      screen.getByLabelText("Account number"),
    ).toHaveAccessibleErrorMessage("Taken.");
    expect(button("Save and return")).toBeEnabled();
  });

  it("stays on the last step when no step has an error", async () => {
    const { component } = render(StepperVertical, {
      initialValues: FULL,
      currentIndex: 3,
      send: () => Promise.reject(new Error("Offline")),
    });

    await user.click(button("Open"));
    await tick();

    expect(component.currentIndex).toBe(3);
    expect(button("Open")).toHaveFocus();
  });

  it("focuses the confirmation, and starts again from the first step", async () => {
    const { component } = render(StepperVertical, {
      initialValues: FULL,
      currentIndex: 3,
    });

    await user.click(button("Open"));
    await vi.waitFor(() =>
      expect(screen.getByRole("heading", { name: "Open now" })).toHaveFocus(),
    );

    await user.click(button("Start again"));
    expect(heading("Company")).toHaveFocus();
    await vi.waitFor(() => expect(component.reachedIndex).toBe(0));
    expect(step("Account")).toBeDisabled();
  });

  it("keeps `reachedIndex` in a list that gets shorter", async () => {
    const { component } = render(StepperVertical, { reachedIndex: 3 });

    component.steps = ["Company", "Account"];
    await tick();

    expect(component.reachedIndex).toBe(1);
  });
});
