import { render, screen } from "@testing-library/svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { user } from "../utils/user";
import DatePicker from "./DatePickerTyped.test.svelte";

const EXAMPLE = `12/24/${new Date().getFullYear()}`;
const ERROR = `Enter a date like ${EXAMPLE}`;

const LEAVE = {
  Tab: () => user.tab(),
  Enter: () => user.keyboard("{Enter}"),
  "a click elsewhere": () => user.click(document.body),
};

/** @param label Replaces the text of the field with this label. */
async function retype(label: string, text: string) {
  const input = await screen.findByLabelText<HTMLInputElement>(label);
  await screen.findByRole("dialog", { hidden: true });
  await user.clear(input);
  await user.type(input, text);
  return input;
}

describe("DatePicker typed text", () => {
  describe.each(Object.entries(LEAVE))("after %s", (_, leave) => {
    it.each(["31/12/2026", "02/30/2026", "tomorrow", "12/24/2026 or later"])(
      "keeps %s and says it isn't a date",
      async (text) => {
        const onchange = vi.fn();
        render(DatePicker, { value: "12/02/2026", onchange });
        const input = await retype("Start", text);
        await leave();

        expect(input).toHaveValue(text);
        expect(input).toBeInvalid();
        expect(screen.getByRole("alert")).toHaveTextContent(ERROR);
        expect(screen.getByRole("status")).toHaveTextContent(text);
        expect(onchange).toHaveBeenCalledTimes(1);
        expect(onchange.mock.calls[0][0].detail).toEqual({
          selectedDates: [],
          dateStr: text,
        });
      },
    );

    it("reads an ISO date", async () => {
      const onchange = vi.fn();
      render(DatePicker, { value: "12/02/2026", onchange });
      const input = await retype("Start", "2026-12-24");
      await leave();

      expect(input).toHaveValue("12/24/2026");
      expect(input).toBeValid();
      expect(screen.getByRole("status")).toHaveTextContent("12/24/2026");
      expect(onchange).toHaveBeenCalledTimes(1);
    });

    it("keeps both ends of a range apart", async () => {
      render(DatePicker, {
        datePickerType: "range",
        valueFrom: "12/02/2026",
        valueTo: "12/10/2026",
      });
      const start = await retype("Start", "31/11/2026");
      await leave();
      const end = await retype("End", "2026-12-24");
      await leave();

      expect(start).toHaveValue("31/11/2026");
      expect(start).toBeInvalid();
      expect(end).toHaveValue("12/24/2026");
      expect(end).toBeValid();
      expect(screen.getByRole("status")).toHaveTextContent(
        "31/11/2026|12/24/2026",
      );
    });
  });

  it.each(["12/24/26", "12-24-2026"])(
    "gives value the date the field shows for %s",
    async (text) => {
      render(DatePicker, { value: "12/02/2026" });
      const input = await retype("Start", text);
      await user.tab();

      expect(input).toHaveValue("12/24/2026");
      expect(screen.getByRole("status")).toHaveTextContent("12/24/2026");
    },
  );

  it("leaves a range's half-typed end alone when Escape closes the calendar", async () => {
    render(DatePicker, {
      datePickerType: "range",
      valueFrom: "12/02/2026",
      valueTo: "12/10/2026",
    });
    const end = await retype("End", "31/12");
    await user.keyboard("{Escape}");
    await user.keyboard("/2026");
    expect(end).toHaveValue("31/12/2026");
    expect(screen.getByRole("status")).toHaveTextContent(
      "12/02/2026|12/10/2026",
    );
  });

  it("drops the error while the text is corrected, and shows it again", async () => {
    render(DatePicker);
    const input = await retype("Start", "tomorrow");
    await user.tab();
    await user.type(input, "x");
    expect(screen.queryByRole("alert")).toBeNull();

    await user.keyboard("{Backspace}");
    await user.tab();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("drops the error when the text is removed or replaced from code", async () => {
    const { rerender } = render(DatePicker);
    const input = await retype("Start", "tomorrow");
    await user.tab();
    await user.clear(input);
    await user.tab();
    expect(input).toBeValid();
    expect(screen.getByRole("status").textContent).toBe("");

    await user.type(input, "tomorrow");
    await user.tab();
    await rerender({ value: "12/10/2026" });
    expect(input).toHaveValue("12/10/2026");
    expect(input).toBeValid();
  });

  it("blocks submission until the text is a date", async () => {
    render(DatePicker);
    const input = await retype("Start", "31/12/2026");
    await user.tab();
    expect(await attemptSubmit()).toBe(false);

    await user.clear(input);
    await user.type(input, "12/31/2026");
    await user.tab();
    expect(await attemptSubmit()).toBe(true);
  });

  it("reads every date of a multiple picker, or none", async () => {
    render(DatePicker, { datePickerType: "multiple" });
    const input = await retype("Start", "12/24/2026, 31/12/2026");
    await user.tab();
    expect(input).toHaveValue("12/24/2026, 31/12/2026");
    expect(input).toBeInvalid();

    await retype("Start", "12/24/2026, 2026-12-31");
    await user.tab();
    expect(input).toHaveValue("12/24/2026, 12/31/2026");
  });

  it("gives the example in displayFormat, on the visible field", async () => {
    render(DatePicker, { displayFormat: "F j, Y", value: "12/02/2026" });
    const input = await retype("Start", "Decembre 24");
    await user.tab();

    await vi.waitFor(() => expect(input).toBeInvalid());
    expect(input).toHaveValue("Decembre 24");
    expect(input).toHaveAccessibleErrorMessage(
      `Enter a date like December 24, ${new Date().getFullYear()}`,
    );

    await retype("Start", "dec 24 2026");
    await user.tab();
    expect(input).toHaveValue("December 24, 2026");
    expect(screen.getByRole("status")).toHaveTextContent("12/24/2026");
  });
});
