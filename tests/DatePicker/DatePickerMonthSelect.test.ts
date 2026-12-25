import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import DatePickerProps from "./DatePickerProps.test.svelte";
import { openCalendar } from "./helpers";

const button = (calendar: HTMLElement, name: string) =>
  within(calendar).getByRole("button", { name });

describe("DatePicker monthSelect", () => {
  it("goes to a month of the year in two presses", async () => {
    render(DatePickerProps, {
      value: "12/10/2026",
      monthSelect: true,
    });
    const calendar = await openCalendar();
    const heading = button(calendar, "December 2026");
    expect(heading).toHaveAttribute("aria-expanded", "false");

    await user.click(heading);
    expect(heading).toHaveTextContent("2026");
    expect(heading).toHaveAttribute("aria-expanded", "true");
    expect(button(calendar, "December 2026")).toHaveFocus();

    await user.click(button(calendar, "March 2026"));
    expect(heading).toHaveTextContent("March 2026");
    expect(
      screen.getByRole("gridcell", { name: "Sunday, March 1, 2026" }),
    ).toHaveFocus();
    expect(screen.getByLabelText("Date")).toHaveValue("12/10/2026");
  });

  it("goes to another year with an arrow, or through twelve years", async () => {
    render(DatePickerProps, {
      value: "12/10/2026",
      monthSelect: true,
      maxDate: "06/30/2028",
    });
    const calendar = await openCalendar();
    const heading = button(calendar, "December 2026");
    await user.click(heading);
    await user.click(button(calendar, "2027"));
    await user.click(button(calendar, "2028"));
    expect(heading).toHaveTextContent("2028");
    expect(button(calendar, "June 2028")).not.toHaveAttribute("aria-disabled");
    expect(button(calendar, "July 2028")).toHaveAttribute("aria-disabled");

    await user.click(heading);
    expect(heading).toHaveTextContent("2019 – 2030");
    await user.click(button(calendar, "2020"));
    await user.click(button(calendar, "May 2020"));
    expect(heading).toHaveTextContent("May 2020");
  });

  it("moves by keyboard, and Escape closes only the choice", async () => {
    render(DatePickerProps, { value: "12/10/2026", monthSelect: true });
    const calendar = await openCalendar();
    await user.tab();
    const heading = button(calendar, "December 2026");
    expect(heading).toHaveFocus();

    await user.keyboard("{Enter}{ArrowUp}{ArrowLeft}");
    expect(button(calendar, "August 2026")).toHaveFocus();
    await user.keyboard("{End}{ArrowRight}");
    expect(button(calendar, "January 2027")).toHaveFocus();
    await user.keyboard("{PageUp}{Enter}");
    expect(heading).toHaveTextContent("January 2026");

    await user.click(heading);
    await user.keyboard("{Escape}");
    expect(heading).toHaveTextContent("January 2026");
    expect(heading).toHaveFocus();
    expect(calendar).toHaveClass("bx--date-picker__calendar--open");
  });
});
