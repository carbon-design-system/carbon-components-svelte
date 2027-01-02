import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import DateTimePicker from "./DateTimePicker.test.svelte";

const START = "2026-12-12T23:00";

const dateInput = () => screen.getByRole("textbox", { name: "Ends, date" });
const timeInput = () => screen.getByRole("combobox", { name: "Ends, time" });

const shown = () =>
  [dateInput(), timeInput()].map((input) => (input as HTMLInputElement).value);

const message = () => screen.queryByRole("alert")?.textContent?.trim();

const type = async (input: HTMLElement, text: string) => {
  await user.clear(input);
  await user.type(input, text);
  await user.tab();
};

const paste = async (input: HTMLElement, text: string) => {
  await user.click(input);
  const pasted = await fireEvent.paste(input, {
    clipboardData: { getData: () => text },
  });
  // jsdom doesn't insert the text itself.
  if (pasted) await user.type(input, text);
  await user.tab();
};

const setup = (props: Record<string, unknown> = {}) => {
  const onchange = vi.fn();
  const onsubmit = vi.fn();
  const { component, rerender } = render(DateTimePicker, {
    props: { onchange, onsubmit, ...props },
  });
  return { component, rerender, onchange, onsubmit };
};

describe("DateTimePicker", () => {
  it("shows the value in the order of the locale", () => {
    setup({ value: "2026-12-12T23:00:00", locale: "de" });
    expect(shown()).toEqual(["12.12.2026", "23:00"]);
  });

  it("has a value once both halves are filled", async () => {
    const { component, onchange } = setup();
    await type(dateInput(), "12/12/2026");
    expect(onchange).not.toHaveBeenCalled();
    await type(timeInput(), "11pm");
    expect(onchange.mock.calls).toEqual([[START]]);
    expect(component.value).toBe(START);
    await user.clear(timeInput());
    await user.tab();
    expect(onchange).toHaveBeenLastCalledWith("");
  });

  it("names the pair and its halves", () => {
    setup();
    expect(screen.getByRole("group", { name: "Ends" })).toContainElement(
      timeInput(),
    );
    expect(screen.getByLabelText("Ends", { selector: "input" })).toBe(
      dateInput(),
    );
  });

  it("sends one value", async () => {
    const { onsubmit } = setup({ value: START, props: { name: "ends" } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect([...onsubmit.mock.calls[0][0]]).toEqual([["ends", START]]);
  });

  it("follows its halves when the form resets", async () => {
    const { component } = setup({ value: START });
    await resetForm();
    expect(shown()).toEqual(["", ""]);
    expect(component.value).toBe("");
  });

  describe("an end after its start", () => {
    it("is on the next day for a time before the start's, and comes back", async () => {
      const { component } = setup({ after: START, value: "2026-12-12T23:30" });
      await type(timeInput(), "2:30am");
      expect(component.value).toBe("2026-12-13T02:30");
      expect(shown()).toEqual(["12/13/2026", "2:30 AM"]);
      expect(screen.getByText("3 h 30 min")).toBeInTheDocument();

      await user.click(timeInput());
      await user.keyboard("{ArrowDown}{Home}{Enter}");
      expect(component.value).toBe("2026-12-12T23:30");
      expect(shown()[0]).toBe("12/12/2026");
    });

    it("keeps a day the user has picked", async () => {
      const { component } = setup({ after: START, value: "2026-12-12T23:30" });
      await type(dateInput(), "12/13/2026");
      await type(timeInput(), "11:30pm");
      expect(component.value).toBe("2026-12-13T23:30");
      expect(screen.getByText("1 day 30 min")).toBeInTheDocument();

      await user.click(timeInput());
      await user.keyboard("{ArrowDown}");
      expect(screen.getAllByRole("option")[0]).toHaveTextContent(/^12:00 AM$/);
    });

    it("keeps the day it has moved to, once the user types it", async () => {
      const { component } = setup({ after: START, value: "2026-12-12T23:30" });
      await type(timeInput(), "2:30am");
      await type(dateInput(), "12/13/2026");
      await type(timeInput(), "11:30pm");
      expect(component.value).toBe("2026-12-13T23:30");
    });

    it("moves with its start, without an event", async () => {
      const { component, onchange } = setup({
        after: START,
        value: "2026-12-13T02:30",
      });
      component.after = "2026-12-20T22:00";
      await tick();
      expect(component.value).toBe("2026-12-21T01:30");
      await waitFor(() => expect(shown()).toEqual(["12/21/2026", "1:30 AM"]));
      expect(onchange).not.toHaveBeenCalled();
    });

    it("stays when the start moves while it's before it", async () => {
      const { component } = setup({
        after: START,
        value: "2026-12-11T02:30",
      });
      expect(message()).toBe("Ends before December 12, 11:00 PM");
      component.after = "2026-12-10T23:00";
      await tick();
      expect(component.value).toBe("2026-12-11T02:30");
      expect(message()).toBeUndefined();
    });

    it("stays when the app sets both", async () => {
      const { component, rerender } = setup({
        after: START,
        value: "2026-12-13T02:30",
      });
      await rerender({
        after: "2026-12-20T22:00",
        value: "2026-12-20T23:00",
      });
      await tick();
      expect(component.value).toBe("2026-12-20T23:00");
    });

    it("says that it's before the start, and blocks the form", async () => {
      const { onsubmit } = setup({ after: START, value: "2026-12-13T02:30" });
      await type(dateInput(), "12/11/2026");
      expect(message()).toBe("Ends before December 12, 11:00 PM");
      expect(dateInput()).toHaveAccessibleErrorMessage(
        "Ends before December 12, 11:00 PM",
      );
      expect(timeInput()).toBeInvalid();
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect(onsubmit).not.toHaveBeenCalled();
    });

    it("writes the days of a length of 24 hours or more", () => {
      setup({ after: START, value: "2026-12-15T02:00" });
      expect(screen.getByText("2 days 3 h")).toBeInTheDocument();
    });
  });

  describe("errors", () => {
    it("is at the empty half once the focus leaves the field", async () => {
      setup();
      await user.type(dateInput(), "12/12/2026");
      await user.tab();
      expect(timeInput()).toHaveFocus();
      expect(message()).toBeUndefined();
      await user.tab();
      await waitFor(() => expect(message()).toBe("Enter a time"));
      expect(timeInput()).toBeInvalid();
      expect(dateInput()).not.toHaveAttribute("aria-invalid");
    });

    it("has none for two empty halves, unless it's required", async () => {
      const { onsubmit } = setup({ props: { required: true } });
      await user.click(dateInput());
      await user.keyboard("{Escape}");
      await user.tab();
      await user.tab();
      expect(message()).toBeUndefined();
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect(message()).toBe("Enter a date");
      expect(onsubmit).not.toHaveBeenCalled();
    });

    it("is at the half with a text that can't be read", async () => {
      setup({ value: START });
      await type(timeInput(), "late");
      expect(message()).toBe("Enter a time like 9:30 AM");
      expect(dateInput()).not.toHaveAttribute("aria-invalid");
      expect(timeInput()).toHaveAttribute("aria-invalid", "true");
    });

    it("says that a day doesn't exist", async () => {
      setup({ value: START });
      await type(dateInput(), "02/30/2026");
      expect(message()).toBe("This day doesn't exist");
    });

    it("is at the half outside the limits", async () => {
      setup({
        value: "2026-12-12T09:00",
        props: { min: "2026-12-10T08:00", max: "2026-12-12T18:00" },
      });
      const text =
        "Enter a date and time from December 10, 8:00 AM to December 12, 6:00 PM";
      await type(timeInput(), "7pm");
      expect(message()).toBe(text);
      expect(dateInput()).not.toHaveAttribute("aria-invalid");
      await type(dateInput(), "12/13/2026");
      expect(message()).toBe(text);
      expect(dateInput()).toHaveAttribute("aria-invalid", "true");
      expect(timeInput()).not.toHaveAttribute("aria-invalid");
    });

    it("leaves the times outside the limits out of the list", async () => {
      setup({
        value: "2026-12-12T09:00",
        props: { max: "2026-12-12T18:00" },
      });
      await user.click(timeInput());
      await user.keyboard("{ArrowDown}{End}");
      expect(screen.getAllByRole("option").at(-1)).toHaveTextContent("6:00 PM");
    });
  });

  describe("a text with a date and a time", () => {
    it.each(["2026-12-12T23:00", "Dec 12, 2026 11 PM"])(
      "fills both halves: %s",
      async (text) => {
        const { component, onchange } = setup();
        await paste(dateInput(), text);
        await waitFor(() => expect(component.value).toBe(START));
        expect(shown()).toEqual(["12/12/2026", "11:00 PM"]);
        expect(onchange).toHaveBeenCalledTimes(1);
      },
    );

    it("fills both halves when it's typed", async () => {
      const { component } = setup();
      await type(dateInput(), "12/12/2026 11pm");
      await waitFor(() => expect(component.value).toBe(START));
      expect(shown()).toEqual(["12/12/2026", "11:00 PM"]);
    });

    it("fills both halves from the time, with the day it has already", async () => {
      const { component, onchange } = setup({ value: "2026-12-12T09:00" });
      await paste(timeInput(), START);
      await waitFor(() => expect(component.value).toBe(START));
      expect(shown()).toEqual(["12/12/2026", "11:00 PM"]);

      await user.clear(timeInput());
      await paste(timeInput(), START);
      expect(shown()).toEqual(["12/12/2026", "11:00 PM"]);
      expect(component.value).toBe(START);
      expect(onchange).toHaveBeenCalledTimes(1);
    });

    it("isn't read with a time zone", async () => {
      const { component } = setup();
      await paste(dateInput(), "2026-12-12T23:00Z");
      expect(component.value).toBe("");
      expect(message()).toMatch(/^Enter a date like 12\/24\/20\d\d$/);
    });

    it("leaves a value with a time zone alone until an edit", async () => {
      const { component } = setup({ value: "2026-12-12T23:00+01:00" });
      expect(shown()).toEqual(["", ""]);
      expect(component.value).toBe("2026-12-12T23:00+01:00");
      await paste(dateInput(), START);
      await waitFor(() => expect(component.value).toBe(START));
    });
  });

  it("writes the time in the digits of the date", () => {
    setup({ value: "2026-12-12T23:00", locale: "ar-EG" });
    expect(timeInput()).toHaveValue("11:00 م");
  });

  it("keeps an unfinished text when the locale changes", async () => {
    const { component } = setup({ value: START });
    await type(timeInput(), "late");
    component.locale = "de";
    await tick();
    expect(shown()).toEqual(["12.12.2026", "late"]);

    await type(dateInput(), "some day");
    component.locale = "en";
    await tick();
    expect(shown()).toEqual(["some day", "late"]);
  });

  it("keeps a text that isn't left yet when the locale changes", async () => {
    const { component } = setup({ value: START });
    await user.clear(dateInput());
    await user.type(dateInput(), "12/2");
    component.locale = "de";
    await tick();
    expect(shown()).toEqual(["12/2", "23:00"]);

    await user.tab();
    await user.clear(timeInput());
    await user.type(timeInput(), "9");
    component.locale = "en";
    await tick();
    expect(shown()[1]).toBe("9");
  });

  it("goes to the empty time after a day is picked", async () => {
    setup();
    await user.click(dateInput());
    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(timeInput()).toHaveFocus());
  });
});
