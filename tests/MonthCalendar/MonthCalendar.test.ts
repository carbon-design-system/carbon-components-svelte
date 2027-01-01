import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import MonthCalendar from "./MonthCalendar.test.svelte";

const day = (name: RegExp) => screen.getByRole("button", { name });
const state = () => screen.getByRole("status").textContent;
const times = (name: RegExp) =>
  within(screen.getByRole("dialog", { name }))
    .getAllByRole("button")
    .map((entry) => entry.textContent?.replaceAll(/\s+/g, " ").trim());

describe("MonthCalendar", () => {
  it("moves between days and on into the next month", async () => {
    const onChange = vi.fn();
    render(MonthCalendar, { onChange });
    await user.tab();
    await user.tab();
    await user.tab();
    expect(day(/^Wednesday, March 10/)).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(day(/^Thursday, March 11, 2 entries$/)).toHaveFocus();
    await user.keyboard("{End}");
    expect(day(/^Saturday, March 13/)).toHaveFocus();
    await user.keyboard("{Home}{ArrowUp}");
    expect(day(/^Sunday, February 28/)).toHaveFocus();
    expect(onChange.mock.calls).toEqual([[{ month: "2027-02" }]]);
    await user.keyboard("{ArrowDown}{ArrowLeft}");
    expect(day(/^Saturday, March 6/)).toHaveFocus();
    expect(state()).toContain("2027-03");
  });

  it("opens a day, selects an entry, and returns to the day", async () => {
    const onSelect = vi.fn();
    render(MonthCalendar, { onSelect });
    day(/^Wednesday, March 10/).focus();
    await user.keyboard("{Enter}");
    expect(times(/^Wednesday, March 10$/)).toEqual([
      "Dredging Mar 8 – 19",
      "Late 4:00 PM – 12:00 AM",
    ]);
    expect(screen.getByRole("button", { name: /^Dredging/ })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        item: expect.objectContaining({ id: "dredge" }),
      }),
    );
    expect(state()).toBe("2027-03 2027-03-10 dredge");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(day(/^Wednesday, March 10/)).toHaveFocus();
    expect(state()).toBe("2027-03 closed dredge");
  });

  it("closes on Tab past the last entry and on a click elsewhere", async () => {
    render(MonthCalendar);
    const date = day(/^Thursday, March 11/);
    await user.click(date);
    await user.tab({ shift: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(date).toHaveFocus();

    await user.click(date);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByText("March 2027"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // The button of the day closes what it opened.
    await user.click(date);
    await user.click(date);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves from one open day to another with a click", async () => {
    render(MonthCalendar);
    await user.click(day(/^Thursday, March 11/));
    await user.click(day(/^Wednesday, March 17/));
    expect(
      screen.getByRole("dialog", { name: "Wednesday, March 17" }),
    ).toBeInTheDocument();
  });

  it("doesn't open a day without entries", async () => {
    render(MonthCalendar);
    await user.click(day(/^Monday, March 1$/));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state()).toContain("closed");
  });

  it("dispatches change for the reader only", async () => {
    const onChange = vi.fn();
    const { rerender } = render(MonthCalendar, { onChange });
    await rerender({ month: "2027-05" });
    expect(screen.getByRole("heading")).toHaveTextContent("May 2027");
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(onChange).toHaveBeenLastCalledWith({ month: "2027-06" });
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(onChange).toHaveBeenLastCalledWith({ month: "2027-03" });
    expect(day(/^Wednesday, March 10/)).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Today" }),
    ).not.toBeInTheDocument();
  });

  it("reads the note of a day with it", async () => {
    render(MonthCalendar, {
      today: new Date(2027, 2, 8, 23, 30),
      dayNote: (date: Date) =>
        date.getTime() === new Date(2027, 2, 8).getTime()
          ? { text: "Storm", kind: "warning" }
          : undefined,
    });
    await tick();
    expect(day(/^Monday, March 8, Storm, 1 entry$/)).toHaveAttribute(
      "aria-current",
      "date",
    );
  });

  it("starts the week on the day of the locale, or the given one", async () => {
    const first = () => screen.getAllByRole("columnheader")[0];
    const { rerender } = render(MonthCalendar);
    expect(first()).toHaveAccessibleName("Sunday");
    await rerender({ firstDayOfWeek: 1 });
    expect(first()).toHaveAccessibleName("Monday");
  });
});
