import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import DatePickerNoteSlot from "./DatePickerNoteSlot.test.svelte";
import DatePickerProps from "./DatePickerProps.test.svelte";
import { openCalendar } from "./helpers";

const freeze = {
  from: "12/18/2026",
  to: "01/03/2027",
  reason: "Year-end freeze",
};

const line = (calendar: HTMLElement) =>
  calendar.querySelector(".bx--date-picker__day-line-text");

const day = (name: string | RegExp) => screen.getByRole("gridcell", { name });

describe("DatePicker reasons for disabled dates", () => {
  it("says why the day under the pointer or the focus is disabled", async () => {
    render(DatePickerProps, { value: "12/17/2026", disabledDates: [freeze] });
    const calendar = await openCalendar();
    expect(line(calendar)?.textContent).toBe("");

    await user.hover(day("Monday, December 21, 2026. Year-end freeze"));
    expect(line(calendar)).toHaveTextContent("Year-end freeze, Dec 18 – Jan 3");
    await user.unhover(calendar);
    expect(line(calendar)?.textContent).toBe("");
  });

  it("reaches a day with a reason by arrow key, and doesn't pick it", async () => {
    render(DatePickerProps, {
      value: "12/17/2026",
      disabledDates: [freeze, "12/16/2026"],
    });
    const calendar = await openCalendar();
    await user.keyboard("{ArrowDown}");
    expect(day("Thursday, December 17, 2026")).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(day(/December 18, 2026/)).toHaveFocus();
    expect(line(calendar)).toHaveTextContent("Year-end freeze");
    await user.keyboard("{Enter}");
    expect(calendar).toBeVisible();
    expect(screen.getByLabelText("Date")).toHaveValue("12/17/2026");

    // A disabled day without a reason is still passed over.
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(day("Tuesday, December 15, 2026")).toHaveFocus();
  });

  it("keeps a typed disabled date, with the reason and the next free day", async () => {
    render(DatePickerProps, { disabledDates: [freeze] });
    const input = screen.getByLabelText("Date");
    await user.type(input, "12/21/2026{Enter}");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Year-end freeze. The next free day is January 4",
    );
    expect(input).toHaveValue("12/21/2026");

    await user.clear(input);
    await user.type(input, "01/04/2027{Enter}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).toHaveValue("01/04/2027");
  });

  it("goes back to today from another month", async () => {
    render(DatePickerProps, {
      value: "01/15/2020",
      disabledDates: [{ match: "01/16/2020", reason: "Holiday" }],
    });
    const calendar = await openCalendar();
    expect(day("Thursday, January 16, 2020. Holiday")).toBeInTheDocument();

    await user.click(within(calendar).getByRole("button", { name: "Today" }));
    expect(
      calendar.querySelector('.bx--date-picker__day[aria-current="date"]'),
    ).toHaveFocus();
    expect(
      within(calendar).queryByRole("button", { name: "Today" }),
    ).not.toBeInTheDocument();
  });

  it("has no line without a reason", async () => {
    render(DatePickerProps, { disabledDates: ["12/21/2026"] });
    const calendar = await openCalendar();
    expect(line(calendar)).toBeNull();
  });
});

describe("DatePicker notes for days", () => {
  it("marks a day and reads its note", async () => {
    render(DatePickerProps, {
      value: "12/10/2026",
      dayDescription: (date: Date) =>
        date.getDate() === 11 ? "2 events" : undefined,
      dayNote: (date: Date) =>
        ({
          8: { text: "Two other windows", kind: "warning" as const },
          10: "Release day",
        })[date.getDate()],
    });
    const calendar = await openCalendar();
    expect(line(calendar)).toHaveTextContent("Release day");
    expect(day("Thursday, December 10, 2026. Release day")).toHaveClass(
      "bx--date-picker__day--note",
    );

    const warning = day("Tuesday, December 8, 2026. Two other windows");
    expect(warning).toHaveClass("bx--date-picker__day--note-warning");
    await user.hover(warning);
    expect(line(calendar)).toHaveTextContent("Two other windows");
    await user.hover(day("Friday, December 11, 2026, 2 events"));
    expect(line(calendar)).toHaveTextContent("2 events");
  });

  it("draws the line with the note slot", async () => {
    render(DatePickerNoteSlot);
    const calendar = await openCalendar();
    expect(line(calendar)).toHaveTextContent("8: Two other windows");
    await user.hover(day("Wednesday, December 9, 2026"));
    expect(line(calendar)?.textContent?.trim()).toBe("");
  });
});
