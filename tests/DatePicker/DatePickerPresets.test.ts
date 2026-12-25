import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import DatePickerProps from "./DatePickerProps.test.svelte";
import { openCalendar } from "./helpers";

const inDays = (days: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
};

const presets = [
  { label: "Today", value: ({ today }: { today: Date }) => today },
  { label: "Tomorrow", value: inDays(1) },
];

describe("DatePicker presets", () => {
  it("picks the day of a preset and closes", async () => {
    render(DatePickerProps, { presets });
    const calendar = await openCalendar();
    const row = within(calendar).getByRole("group", { name: "Shortcuts" });
    within(row).getByRole("button", { name: "Today" }).focus();
    await user.keyboard("{Enter}");

    const input = screen.getByLabelText<HTMLInputElement>("Date");
    expect(new Date(input.value)).toEqual(inDays(0));
    expect(input).toHaveFocus();
    expect(calendar).not.toHaveClass("bx--date-picker__calendar--open");
  });

  it("disables a preset for a day that can't be picked", async () => {
    const { rerender } = render(DatePickerProps, {
      presets,
      disabledDates: [inDays(0)],
    });
    await openCalendar();
    const today = screen.getByRole("button", { name: "Today" });
    const tomorrow = screen.getByRole("button", { name: "Tomorrow" });
    expect(today).toBeDisabled();
    expect(tomorrow).toBeEnabled();

    await rerender({ presets, disabledDates: [], maxDate: inDays(0) });
    expect(today).toBeEnabled();
    expect(tomorrow).toBeDisabled();
  });
});
