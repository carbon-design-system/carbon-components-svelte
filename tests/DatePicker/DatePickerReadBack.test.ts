import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import DatePickerReadBack from "./DatePickerReadBack.test.svelte";
import { findDay, openCalendar } from "./helpers";

function inWords(date: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    calendar: "gregory",
  }).format(date);
}

function readBack(input: HTMLElement) {
  return input
    .closest(".bx--date-picker-container")
    ?.querySelector("[id^='readback-']");
}

async function typeAndCommit(input: HTMLElement, text: string) {
  await user.clear(input);
  await user.type(input, text);
  await user.tab();
}

describe("DatePicker read-back", () => {
  it("shows an ambiguous typed date in words once the input commits it", async () => {
    render(DatePickerReadBack);
    const input = screen.getByLabelText("Date");

    await user.type(input, "04/11/2026");
    expect(readBack(input)).toBeNull();

    await user.tab();
    const text = inWords(new Date(2026, 10, 4));
    await vi.waitFor(() => expect(readBack(input)).toHaveTextContent(text));
    expect(readBack(input)).toHaveClass("bx--form__helper-text");
    expect(input).toHaveAccessibleDescription(text);

    // Typing again hides it until the next commit.
    await user.type(input, "{Backspace}7");
    expect(readBack(input)).toBeNull();
    expect(input).not.toHaveAccessibleDescription(text);
    await user.tab();
    expect(
      await screen.findByText(inWords(new Date(2027, 10, 4))),
    ).toBeInTheDocument();
  });

  it.each([
    { name: "a day over 12", dateFormat: "d/m/Y", typed: "13/11/2026" },
    {
      name: "the same day and month",
      dateFormat: "d/m/Y",
      typed: "05/05/2026",
    },
    { name: "a spelled month", dateFormat: "d M Y", typed: "04 Nov 2026" },
    { name: "a leading year", dateFormat: "Y-m-d", typed: "2026-11-04" },
  ])("reads nothing back for $name", async ({ dateFormat, typed }) => {
    render(DatePickerReadBack, { dateFormat });
    const input = screen.getByLabelText("Date");

    await typeAndCommit(input, typed);

    expect(input).toHaveValue(typed);
    expect(readBack(input)).toBeNull();
  });

  it("reads nothing back with `readBackAmbiguous` off", async () => {
    render(DatePickerReadBack, { readBackAmbiguous: false });
    const input = screen.getByLabelText("Date");

    await typeAndCommit(input, "04/11/2026");

    expect(readBack(input)).toBeNull();
  });

  it("keeps the consumer's helper text and gives way to invalid text", async () => {
    const { rerender } = render(DatePickerReadBack, {
      helperText: "Day first",
    });
    const input = screen.getByLabelText("Date");

    await typeAndCommit(input, "04/11/2026");

    const text = inWords(new Date(2026, 10, 4));
    await screen.findByText(text);
    expect(screen.getByText("Day first")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(`Day first ${text}`);

    await rerender({ invalid: true });
    expect(screen.queryByText(text)).toBeNull();
    expect(screen.queryByText("Day first")).toBeNull();
  });

  it("formats with `locale` or `readBackText`", async () => {
    const { rerender } = render(DatePickerReadBack, { locale: "de" });
    const input = screen.getByLabelText("Date");

    await typeAndCommit(input, "04/11/2026");
    expect(
      await screen.findByText(inWords(new Date(2026, 10, 4), "de")),
    ).toBeInTheDocument();

    await rerender({ customText: true });
    expect(await screen.findByText("Read as 4")).toBeInTheDocument();
  });

  it("reads nothing back in the fluid variant", async () => {
    render(DatePickerReadBack, { fluid: true });
    const input = screen.getByLabelText("Date");

    await typeAndCommit(input, "04/11/2026");

    expect(readBack(input)).toBeNull();
  });

  describe("with a calendar", () => {
    it("reads back a typed date, and hides once another day is picked", async () => {
      render(DatePickerReadBack, { datePickerType: "single" });
      const input = screen.getByLabelText("Date");
      await screen.findByLabelText(/^Choose a /);

      await typeAndCommit(input, "4/11/2026");

      expect(input).toHaveValue("04/11/2026");
      const text = inWords(new Date(2026, 10, 4));
      expect(await screen.findByText(text)).toBeInTheDocument();

      const calendar = await openCalendar();
      await user.click(findDay(calendar, "20"));

      expect(input).toHaveValue("20/11/2026");
      await vi.waitFor(() => expect(screen.queryByText(text)).toBeNull());
    });

    it("reads nothing back when the swapped date can't be picked", async () => {
      render(DatePickerReadBack, {
        datePickerType: "single",
        maxDate: "30/06/2026",
      });
      const input = screen.getByLabelText("Date");
      await screen.findByLabelText(/^Choose a /);

      // 11 April 2026 could be 4 November, which is after `maxDate`.
      await typeAndCommit(input, "11/04/2026");

      expect(input).toHaveValue("11/04/2026");
      expect(readBack(input)).toBeNull();
    });

    it("reads back each input of a range", async () => {
      render(DatePickerReadBack, { datePickerType: "range" });
      const start = screen.getByLabelText("Date");
      const end = screen.getByLabelText("End date");
      await screen.findByLabelText(/^Choose a /);

      await typeAndCommit(start, "04/11/2026");
      await typeAndCommit(end, "07/11/2026");

      expect(readBack(start)).toHaveTextContent(inWords(new Date(2026, 10, 4)));
      expect(readBack(end)).toHaveTextContent(inWords(new Date(2026, 10, 7)));
    });
  });
});
