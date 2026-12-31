import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import TimeSlotPicker from "./TimeSlotPicker.test.svelte";

/** Hours of UTC in December 2026, or in January 2027 with `january`. */
const december = (day: number, ...hours: number[]) =>
  hours.map((hour) => new Date(Date.UTC(2026, 11, day, hour)));
const january = (day: number, ...hours: number[]) =>
  hours.map((hour) => new Date(Date.UTC(2027, 0, day, hour)));

const SLOTS = [
  ...december(3, 9, 10, 11),
  ...december(10, 15, 16),
  ...december(17, 8, 9, 10, 11, 12, 13, 17),
];

/** Intl writes a narrow no-break space before AM and PM. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replace(/\s+/g, " ").trim();

const heading = () =>
  plain(screen.getByRole("heading", { level: 2 }).textContent);
const times = () =>
  screen.queryAllByRole("radio").map((radio) => plain(radio.textContent));
const time = (name: string) => {
  const found = screen
    .getAllByRole("radio")
    .find((radio) => plain(radio.textContent) === name);
  if (!found) throw new Error(`No time ${name}`);
  return found;
};
const day = (name: RegExp) => screen.getByRole("gridcell", { name });
const press = (name: string | RegExp) =>
  user.click(screen.getByRole("button", { name }));
const chosen = () => document.querySelector("output")?.textContent;

describe("TimeSlotPicker", () => {
  it("opens on the first day with a free time, in a later month too", () => {
    render(TimeSlotPicker, { slots: january(12, 9) });

    expect(heading()).toBe("Tuesday, January 12");
    expect(screen.getByRole("grid")).toHaveAccessibleName("January 2027");
    expect(times()).toEqual(["9:00 AM"]);
  });

  it("chooses a time, with its end", async () => {
    const onEvent = vi.fn();
    render(TimeSlotPicker, { slots: SLOTS, duration: 30, onEvent });

    expect(time("10:00 AM")).toHaveAccessibleName(/^10:00\sAM to 10:30\sAM$/);
    await user.click(time("10:00 AM"));

    expect(time("10:00 AM")).toBeChecked();
    expect(onEvent).toHaveBeenLastCalledWith("change", {
      value: new Date("2026-12-03T10:00:00Z"),
      end: new Date("2026-12-03T10:30:00Z"),
      timeZone: "UTC",
    });
    expect(
      plain(screen.getByRole("button", { name: /Book/ }).textContent),
    ).toBe("Book 10:00 AM");
  });

  it("goes through the times with the arrow keys, from one Tab stop", async () => {
    render(TimeSlotPicker, { slots: SLOTS });

    time("9:00 AM").focus();
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(document.activeElement).toBe(time("11:00 AM"));
    expect(time("11:00 AM")).toBeChecked();

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(time("9:00 AM"));
    expect(
      screen.getAllByRole("radio").filter((radio) => radio.tabIndex === 0),
    ).toEqual([time("9:00 AM")]);
  });

  it("clears the time when another day is picked, not for the same one", async () => {
    const onEvent = vi.fn();
    render(TimeSlotPicker, {
      slots: SLOTS,
      value: new Date("2026-12-03T10:00:00Z"),
      onEvent,
    });

    await user.click(day(/December 3,/));
    expect(chosen()).toBe("2026-12-03T10:00:00.000Z");

    await user.click(day(/December 10,/));
    expect(heading()).toBe("Thursday, December 10");
    expect(chosen()).toBe("none");
    expect(onEvent).toHaveBeenLastCalledWith("change", {
      value: null,
      end: undefined,
      timeZone: "UTC",
    });
  });

  it("stays on the day of a time the app sets and clears", async () => {
    const { rerender } = render(TimeSlotPicker, { slots: SLOTS });
    await user.click(day(/December 10,/));
    await user.click(time("3:00 PM"));

    await rerender({ value: december(17, 8)[0] });
    expect(heading()).toBe("Thursday, December 17");

    await rerender({ value: null });
    expect(heading()).toBe("Thursday, December 17");
  });

  it("puts more than six times under headings", async () => {
    render(TimeSlotPicker, { slots: SLOTS });
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);

    await user.click(day(/December 17,/));

    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map(({ textContent }) => plain(textContent)),
    ).toEqual(["Morning", "Afternoon", "Evening"]);
  });

  it("marks days with few times, and says why the others can't be picked", () => {
    render(TimeSlotPicker, { slots: SLOTS });

    expect(day(/December 10, 2026/)).toHaveAccessibleName(
      "Thursday, December 10, 2026. 2 free times",
    );
    expect(day(/December 3, 2026/)).toHaveAccessibleName(
      "Thursday, December 3, 2026",
    );
    expect(day(/December 4, 2026/)).toHaveAccessibleName(
      "Friday, December 4, 2026. No free times",
    );
    // A day that is over needs no reason.
    expect(day(/December 1, 2026/)).toHaveAccessibleName(
      "Tuesday, December 1, 2026",
    );
  });

  describe("time zone", () => {
    it("stays on the day a time has in a new zone when it is cleared", async () => {
      const { rerender } = render(TimeSlotPicker, {
        slots: [...december(10, 9, 20), ...december(11, 9)],
        timeZones: ["UTC", "Asia/Tokyo"],
      });
      await user.click(day(/December 10,/));
      await user.click(time("8:00 PM"));

      await rerender({ timeZone: "Asia/Tokyo", value: december(10, 20)[0] });
      expect(heading()).toBe("Friday, December 11");

      await rerender({ value: null });
      expect(heading()).toBe("Friday, December 11");
    });

    it("takes a late time to the next day, and the calendar with it", async () => {
      const { rerender } = render(TimeSlotPicker, {
        slots: december(31, 20),
        value: december(31, 20)[0],
        timeZones: ["UTC", "Asia/Tokyo"],
      });
      expect(heading()).toBe("Thursday, December 31");

      await rerender({ timeZone: "Asia/Tokyo" });

      expect(heading()).toBe("Friday, January 1");
      expect(screen.getByRole("grid")).toHaveAccessibleName("January 2027");
      expect(time("5:00 AM")).toBeChecked();
      expect(screen.getByText("Times in Tokyo, UTC+9")).toBeInTheDocument();
    });

    it("changes from the line, which takes the focus back", async () => {
      render(TimeSlotPicker, {
        slots: SLOTS,
        timeZones: ["UTC", "Asia/Tokyo", "Europe/Berlin"],
      });

      await press("Change");
      const field = screen.getByRole("combobox", { name: "Time zone" });
      expect(document.activeElement).toBe(field);
      await user.keyboard("Berl{Enter}");

      expect(screen.getByText("Times in Berlin, UTC+1")).toBeInTheDocument();
      expect(times()).toEqual(["10:00 AM", "11:00 AM", "12:00 PM"]);
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Change" }),
      );
    });

    it("keeps the zone on Escape", async () => {
      render(TimeSlotPicker, { slots: SLOTS });

      await press("Change");
      await user.keyboard("{Escape}");

      expect(screen.getByText("Times in UTC")).toBeInTheDocument();
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Change" }),
      );
    });

    it("can't be changed with one zone, which stands in for the reader's", () => {
      render(TimeSlotPicker, {
        slots: SLOTS,
        timeZone: "",
        timeZones: ["Asia/Tokyo"],
      });

      expect(times()).toEqual(["6:00 PM", "7:00 PM", "8:00 PM"]);
      expect(screen.queryByRole("button", { name: "Change" })).toBeNull();
    });

    it("tells the two times of the hour that comes twice apart", () => {
      render(TimeSlotPicker, {
        slots: [4, 5, 6, 7].map(
          (hour) => new Date(Date.UTC(2027, 10, 7, hour, 30)),
        ),
        timeZone: "America/New_York",
      });

      expect(times()).toEqual([
        "12:30 AM",
        "1:30 AM EDT",
        "1:30 AM EST",
        "2:30 AM",
      ]);
    });
  });

  describe("a chosen time that is gone", () => {
    it("was taken: clears it, and keeps the day and the focus", async () => {
      const onEvent = vi.fn();
      const { rerender } = render(TimeSlotPicker, { slots: SLOTS, onEvent });
      await user.click(day(/December 10,/));
      await user.click(time("4:00 PM"));

      await rerender({
        slots: SLOTS.filter((slot) => slot.getUTCHours() !== 16),
      });

      expect(heading()).toBe("Thursday, December 10");
      expect(chosen()).toBe("none");
      expect(screen.getByText(/^4:00\sPM was just taken$/)).toBeInTheDocument();
      expect(onEvent).toHaveBeenLastCalledWith(
        "change",
        expect.objectContaining({ value: null }),
      );
      expect(document.activeElement).toBe(time("3:00 PM"));

      await user.click(time("3:00 PM"));
      expect(screen.queryByText(/just taken/)).toBeNull();
    });

    it("isn't taken when the times of another month replace it", async () => {
      const load = ({ start }: { start: Date }) =>
        start.getUTCMonth() === 10 ? SLOTS : january(12, 9);
      render(TimeSlotPicker, { load });
      await press("Release");
      await user.click(time("10:00 AM"));

      await press("Next month");
      await press("Release");

      expect(screen.getByRole("grid")).toHaveAccessibleName("January 2027");
      expect(heading()).toBe("Thursday, December 3");
      expect(times()).toEqual(["9:00 AM", "10:00 AM", "11:00 AM"]);
      expect(time("10:00 AM")).toBeChecked();

      await press("Previous month");
      expect(chosen()).toBe("2026-12-03T10:00:00.000Z");
      await press("Release");
      expect(time("10:00 AM")).toBeChecked();
      expect(screen.queryByText(/just taken/)).toBeNull();
    });

    it("isn't taken before the times have loaded", async () => {
      render(TimeSlotPicker, {
        load: () => SLOTS,
        value: new Date("2026-12-10T16:00:00Z"),
      });
      expect(chosen()).toBe("2026-12-10T16:00:00.000Z");

      await press("Release");

      expect(time("4:00 PM")).toBeChecked();
    });
  });

  describe("months", () => {
    it("shows the first free day of another month", async () => {
      render(TimeSlotPicker, { slots: [...SLOTS, ...january(12, 9)] });

      await press("Next month");

      expect(heading()).toBe("Tuesday, January 12");
    });

    it("goes on from a month without free times, up to maxDate", async () => {
      const onEvent = vi.fn();
      render(TimeSlotPicker, { onEvent, maxDate: new Date(2027, 0, 20) });
      expect(heading()).toBe("No free times in December");
      expect(screen.queryByRole("button", { name: /Book/ })).toBeNull();

      await press("Show January");

      expect(heading()).toBe("No free times in January");
      expect(screen.queryByRole("button", { name: /^Show/ })).toBeNull();
      expect(document.activeElement).toHaveTextContent(
        "No free times in January",
      );
      expect(onEvent.mock.calls.map(([name]) => name)).toEqual([
        "view",
        "view",
      ]);
    });

    it("shows no times and gives no reasons while a month loads", async () => {
      render(TimeSlotPicker, { load: () => SLOTS });
      await waitFor(() =>
        expect(screen.queryByText(/No free times/)).toBeNull(),
      );

      expect(times()).toEqual([]);
      expect(day(/December 10, 2026/)).toHaveAccessibleName(
        "Thursday, December 10, 2026",
      );

      await press("Release");
      expect(heading()).toBe("Thursday, December 3");
    });
  });
});
