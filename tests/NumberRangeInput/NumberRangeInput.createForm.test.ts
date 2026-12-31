import { render, screen, within } from "@testing-library/svelte";
import { createForm } from "../../src/Form/create-form.js";
import { user } from "../utils/user";
import Fixture from "./NumberRangeInput.createForm.test.svelte";

type Range = [number | null, number | null];

const setup = (props = {}) => {
  const submit = vi.fn();
  const form = createForm({
    initialValues: { price: [null, null] as Range },
    submit,
  });
  render(Fixture, { form, ...props });
  const group = within(screen.getByRole("group", { name: "Price" }));
  return {
    submit,
    group,
    min: group.getByRole("spinbutton", { name: /^Minimum/ }),
    max: group.getByRole("spinbutton", { name: /^Maximum/ }),
    save: () => user.click(screen.getByRole("button", { name: "Save" })),
  };
};

describe("NumberRangeInput with createForm", () => {
  it("shows a problem with one end on that end, and focuses it", async () => {
    const { submit, group, min, max, save } = setup();
    await user.type(min, "200");
    await user.type(max, "100");
    await save();
    expect(submit).not.toHaveBeenCalled();
    expect(
      group.getByText("Must not be below the minimum, 200."),
    ).toBeInTheDocument();
    expect(min).not.toHaveAttribute("aria-invalid");
    expect(max).toHaveAccessibleErrorMessage(
      "Must not be below the minimum, 200.",
    );

    await user.click(screen.getByRole("link"));
    expect(max).toHaveFocus();

    await user.clear(max);
    await user.type(max, "300");
    await save();
    expect(submit.mock.calls[0][0]).toEqual({ price: [200, 300] });
  });

  it("names both empty ends on submit", async () => {
    const { min, max, save } = setup({ allowOpen: false });
    await save();
    expect(min).toHaveAccessibleErrorMessage("Enter a minimum.");
    expect(max).toHaveAccessibleErrorMessage("Enter a maximum.");
  });
});
