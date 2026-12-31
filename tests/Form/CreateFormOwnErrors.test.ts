import { render, screen } from "@testing-library/svelte";
import { get } from "svelte/store";
import { createForm } from "../../src/Form/create-form.js";
import { user } from "../utils/user";
import Fixture from "./CreateFormOwnErrors.test.svelte";

const setup = async (required = {}, initialStart = "", maxDate = "") => {
  const submit = vi.fn();
  const form = createForm({
    initialValues: {
      freezes: [{ start: initialStart }],
      name: "",
      tags: [] as string[],
    },
    required,
    submit,
  });
  render(Fixture, { form, maxDate: maxDate || undefined });
  await screen.findByRole("dialog", { hidden: true });
  const start = screen.getByLabelText("Start");
  const save = () => user.click(screen.getByRole("button", { name: "Save" }));
  const errors = () => get(form.errorList).map(({ name }) => name);
  return { form, submit, start, save, errors };
};

describe("createForm with a field that refuses its text", () => {
  it("doesn't send it, and takes the corrected one", async () => {
    const { form, submit, start, save, errors } = await setup();
    await user.type(start, "soon");
    await save();
    await vi.waitFor(() => expect(start).toHaveFocus());
    expect(submit).not.toHaveBeenCalled();
    expect(get(form.errorList)[0].message).toMatch(/^Enter a date like/);

    await user.clear(start);
    await user.type(start, "later");
    await user.tab();
    expect(errors()).toEqual(["freezes.0.start"]);

    await user.clear(start);
    await user.type(start, "12/24/2026");
    await user.tab();
    expect(errors()).toEqual([]);
    expect(start).toBeValid();
    await save();
    expect(submit.mock.calls[0][0].freezes).toEqual([{ start: "12/24/2026" }]);
  });

  it("lists it with the errors of the rules, in the order of the page", async () => {
    const { start, save, errors } = await setup({ name: "Enter a name" });
    await user.type(start, "soon");
    await save();
    expect(errors()).toEqual(["freezes.0.start", "name"]);
  });

  it("opens a closed entry with it", async () => {
    const { start, save } = await setup();
    await user.type(start, "soon");
    const header = screen.getByRole("button", {
      name: /Freeze/,
      expanded: true,
    });
    await user.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
    await save();
    await vi.waitFor(() => expect(start).toHaveFocus());
    expect(header).toHaveAttribute("aria-expanded", "true");
  });

  describe.each(["", "12/02/2027"])("with %j saved", (saved) => {
    it.each(["reset", "undo"] as const)(
      "drops a day that can't be picked on %s",
      async (action) => {
        const { form, start, save, errors } = await setup(
          {},
          saved,
          "12/31/2027",
        );
        await user.clear(start);
        await user.type(start, "12/21/2028");
        await save();
        expect(get(form.errorList)[0].message).toBe(
          "Enter a date up to December 31, 2027",
        );

        if (action === "reset") form.reset();
        else form.undo("freezes.0.start");
        await vi.waitFor(() => expect(start).toHaveValue(saved));
        await vi.waitFor(() => expect(errors()).toEqual([]));
      },
    );
  });

  it("says why a day can't be picked after it asked for one", async () => {
    const { start, save } = await setup(
      { "freezes.*.start": "Enter a date" },
      "",
      "12/31/2027",
    );
    await save();
    await user.type(start, "12/21/2028");
    await user.tab();
    await vi.waitFor(() =>
      expect(start).toHaveAccessibleErrorMessage(
        "Enter a date up to December 31, 2027",
      ),
    );
  });

  it("keeps the form's own text for a tag that isn't added yet", async () => {
    const { form, save } = await setup({ tags: "Name a team" });
    await user.type(screen.getByRole("textbox", { name: "Tags" }), "op");
    await save();
    expect(get(form.errorList)[0].message).toBe("Name a team");
  });
});
