import { render, screen, waitFor } from "@testing-library/svelte";
import { get } from "svelte/store";
import { createForm } from "../../src/Form/create-form.js";
import { user } from "../utils/user";
import Fixture from "./CreateForm.test.svelte";
import GroupFixture from "./CreateFormGroup.test.svelte";

const setup = () => {
  const submit = vi.fn();
  const form = createForm({
    id: "supplier",
    initialValues: {
      phones: [{ number: "1" }, { number: "2" }, { number: "3" }],
    },
    required: { "phones.*.number": "Enter a number." },
    submit,
  });
  render(Fixture, { props: { form } });
  const shown = () =>
    screen
      .getAllByRole("textbox")
      .map((input) => (input as HTMLInputElement).value);
  return { form, submit, shown };
};

describe("createForm in a component", () => {
  it("keeps bound values with their row when rows move", async () => {
    const { form, submit, shown } = setup();
    await user.type(screen.getByLabelText("Phone 3"), "0");

    await user.click(screen.getByRole("button", { name: "Move 3 up" }));
    expect(shown()).toEqual(["30", "1", "2"]);
    await user.click(screen.getByRole("button", { name: "Remove 2" }));
    expect(shown()).toEqual(["30", "2"]);

    await user.type(screen.getByLabelText("Phone 2"), "5");
    expect(get(form.values).phones).toEqual([
      { number: "30" },
      { number: "25" },
    ]);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("focuses the field of a single error", async () => {
    const { submit } = setup();
    await user.clear(screen.getByLabelText("Phone 2"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.getByLabelText("Phone 2")).toHaveFocus());
    expect(screen.getByLabelText("Phone 2")).toBeInvalid();
    expect(submit).not.toHaveBeenCalled();
  });

  it("shows the error of a field without a store when the user leaves it", async () => {
    const form = createForm({
      initialValues: { address: { street: "", city: "" } },
      rules: {
        "address.city": (city) => (/\d/.test(city) ? "Enter a city." : ""),
      },
    });
    render(GroupFixture, { props: { form } });
    const city = screen.getByLabelText("City");

    await user.type(city, "10115");
    expect(city).toBeValid();
    await user.tab();
    await waitFor(() => expect(city).toBeInvalid());
    expect(city).toHaveAccessibleErrorMessage("Enter a city.");
    expect(screen.getByLabelText("Street")).toBeValid();
  });
});
