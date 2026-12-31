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

  it("goes on from the focused day when value changes from outside", async () => {
    const { rerender } = render(DateCalendar, {
      value: new Date(2024, 2, 15),
    });

    screen.getByRole("gridcell", { name: "Friday, March 15, 2024" }).focus();
    await user.keyboard("{ArrowRight}");
    await rerender({ value: new Date(2024, 2, 4) });
    await user.keyboard("{ArrowRight}");

    expect(document.activeElement).toHaveAccessibleName(
      "Sunday, March 17, 2024",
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

  describe("notes and reasons", () => {
    const line = () =>
      document.querySelector(".bx--date-picker__day-line-text")?.textContent;
    const day = (name: string) => screen.getByRole("gridcell", { name });

    it("says why the day with the focus can't be picked", async () => {
      render(DateCalendar, {
        value: new Date(2024, 2, 14),
        isDateDisabled: (date: Date) =>
          date.getDate() === 15 && "Year-end freeze",
      });

      day("Thursday, March 14, 2024").focus();
      await user.keyboard("{ArrowRight}{Enter}");

      expect(document.activeElement).toBe(
        day("Friday, March 15, 2024. Year-end freeze"),
      );
      expect(line()?.trim()).toBe("Year-end freeze");
      expect(screen.getByRole("gridcell", { selected: true })).toBe(
        day("Thursday, March 14, 2024"),
      );
    });

    it("follows the focus to the same place in the next month", async () => {
      render(DateCalendar, {
        value: new Date(2023, 1, 8),
        dayNote: (date: Date) => `Month ${date.getMonth() + 1}`,
      });

      day("Wednesday, February 8, 2023. Month 2").focus();
      await user.keyboard("{PageDown}");

      expect(line()?.trim()).toBe("Month 3");
    });

    it("shows a day's note under the pointer, else what the mark means", async () => {
      render(DateCalendar, {
        month: new Date(2024, 2, 1),
        dayNote: (date: Date) =>
          date.getDate() === 8 ? "2 free times" : undefined,
        noteLegendText: "Few times left",
      });
      expect(line()?.trim()).toBe("Few times left");

      const noted = day("Friday, March 8, 2024. 2 free times");
      await user.hover(noted);
      expect(line()?.trim()).toBe("2 free times");

      await user.unhover(noted);
      expect(line()?.trim()).toBe("Few times left");
    });

    it("keeps the line in a month without reasons", async () => {
      render(DateCalendar, {
        month: new Date(2024, 2, 1),
        isDateDisabled: (date: Date) => date.getMonth() === 1 && "Closed",
      });

      await user.click(screen.getByRole("button", { name: "Next month" }));
      await user.click(screen.getByRole("button", { name: "Next month" }));

      expect(line()?.trim()).toBe("");
    });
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
