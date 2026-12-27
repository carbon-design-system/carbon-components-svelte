import { render, screen } from "@testing-library/svelte";
import DateCalendar from "carbon-components-svelte/DatePicker/DateCalendar.svelte";
import { user } from "../utils/user";

describe("DateCalendar", () => {
  it("moves through days and months from the keyboard, and picks with Enter", async () => {
    render(DateCalendar, {
      value: new Date(2024, 2, 15),
      today: new Date(2024, 2, 9),
    });

    screen.getByRole("gridcell", { name: "Friday, March 15, 2024" }).focus();
    await user.keyboard("{ArrowDown}{PageDown}{Enter}");

    expect(screen.getByRole("grid")).toHaveAccessibleName("April 2024");
    expect(
      screen.getByRole("gridcell", { selected: true }),
    ).toHaveAccessibleName("Monday, April 22, 2024");
    expect(document.activeElement).toBe(
      screen.getByRole("gridcell", { selected: true }),
    );
  });

  it.each([
    ["{PageUp}", new Date(2024, 2, 31), "Thursday, February 29, 2024"],
    ["{PageDown}", new Date(2024, 0, 31), "Thursday, February 29, 2024"],
    ["{PageDown}", new Date(2024, 11, 31), "Friday, January 31, 2025"],
  ])(
    "stays in the next month over on %s from the 31st",
    async (key, value, expected) => {
      render(DateCalendar, { value, today: value });

      screen.getByRole("gridcell", { selected: true }).focus();
      await user.keyboard(key);

      expect(document.activeElement).toHaveAccessibleName(expected);
    },
  );

  it("disables days when minDate changes after mount", async () => {
    const { rerender } = render(DateCalendar, {
      month: new Date(2024, 2, 15),
    });
    const day = () =>
      screen.getByRole("gridcell", { name: "Friday, March 8, 2024" });
    expect(day()).not.toHaveAttribute("aria-disabled");

    await rerender({ minDate: new Date(2024, 2, 10) });

    expect(day()).toHaveAttribute("aria-disabled", "true");
  });

  it.each([
    ["en", "March 2024"],
    ["ja", "2024年3月"],
    ["zh", "2024年3月"],
    ["ar", "مارس 2024"],
  ])("writes the %s heading in the locale's order", (locale, heading) => {
    render(DateCalendar, { locale, month: new Date(2024, 2, 15) });

    expect(screen.getByRole("grid")).toHaveAccessibleName(heading);
    expect(
      document.querySelector(".bx--date-picker__month-label"),
    ).toHaveTextContent(heading);
  });
});
