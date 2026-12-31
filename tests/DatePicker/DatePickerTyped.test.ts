import { fireEvent, render, screen } from "@testing-library/svelte";
import { naturalDate } from "carbon-components-svelte/DatePicker/natural-date.js";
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
    it.each(["45/13/2026", "tomorrow", "12/24/2026 or later"])(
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
    const input = await retype("Start", "45/13/2026");
    await user.tab();
    expect(await attemptSubmit()).toBe(false);

    await user.clear(input);
    await user.type(input, "12/31/2026");
    await user.tab();
    expect(await attemptSubmit()).toBe(true);
  });

  it("reads every date of a multiple picker, or none", async () => {
    render(DatePicker, { datePickerType: "multiple" });
    const input = await retype("Start", "12/24/2026, 45/13/2026");
    await user.tab();
    expect(input).toHaveValue("12/24/2026, 45/13/2026");
    expect(input).toBeInvalid();

    await retype("Start", "12/24/2026, 2026-12-31");
    await user.tab();
    expect(input).toHaveValue("12/24/2026, 12/31/2026");
  });

  it("keeps a day once in a typed list", async () => {
    render(DatePicker, { datePickerType: "multiple" });
    const input = await retype("Start", "12/24/2026, 12/31/2026, 2026-12-24");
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

describe("DatePicker dates in other ways than the format", () => {
  const status = () => screen.getByRole("status").textContent;
  const readBack = (input: HTMLElement) =>
    input
      .closest(".bx--date-picker-container")
      ?.querySelector("[id^='readback-']")?.textContent;

  // Only the date, so that the timers of the calendar and `user` run.
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 15), toFake: ["Date"] });
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ["12/14/2026", "12/14/2026", "Monday, in 12 days"],
    ["24 dec", "12/24/2026", "Thursday, in 22 days"],
    ["2026-12-16T09:00:00Z", "12/16/2026", "Wednesday, in 14 days"],
    [
      "04/11",
      "04/11/2027",
      "Sunday, in 4 months. Or did you mean Nov 4, 2027?",
    ],
    ["nov 4", "11/04/2027", "Thursday, in 11 months"],
  ])("shows %s as %s, with %s", async (text, shown, line) => {
    render(DatePicker, { config: { readBack: "always" } });
    const input = await retype("Start", text);
    await user.tab();
    expect(input).toHaveValue(shown);
    expect(status()).toBe(shown);
    await vi.waitFor(() => expect(readBack(input)).toBe(line));
  });

  it("offers the other reading in its own year", async () => {
    vi.setSystemTime(new Date(2027, 5, 1));
    render(DatePicker, { config: { readBack: "always" } });
    const input = await retype("Start", "04/11");
    await user.tab();
    expect(input).toHaveValue("04/11/2028");
    await user.click(
      await screen.findByRole("button", { name: /Nov 4, 2027/ }),
    );
    expect(input).toHaveValue("11/04/2027");
  });

  it("keeps a day that can't be picked, and doesn't take its other reading", async () => {
    render(DatePicker, {
      config: {
        readBack: "always",
        disabledDates: [
          { from: "04/01/2027", to: "04/30/2027", reason: "Closed in April" },
        ],
      },
    });
    const input = await retype("Start", "4.11.");
    await user.tab();
    expect(input).toHaveValue("4.11.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Closed in April. The next free day is May 1",
    );
  });

  it.each([
    [{}, "This day doesn't exist"],
    [{ patternInvalidText: "Kein Datum" }, "Kein Datum"],
    [
      { patternInvalidText: "Kein Datum", noSuchDayText: "Gibt es nicht" },
      "Gibt es nicht",
    ],
  ])("says that a day doesn't exist with %j", async (field, message) => {
    render(DatePicker, { field });
    const input = await retype("Start", "02/30/2027");
    await user.tab();
    expect(input).toHaveValue("02/30/2027");
    expect(screen.getByRole("alert")).toHaveTextContent(message);

    await retype("Start", "02/28/2027");
    await user.tab();
    expect(input).toBeValid();
  });

  it("counts the end of a range from its start", async () => {
    render(DatePicker, { datePickerType: "range" });
    await retype("Start", "dec 20, 2027");
    await user.tab();
    await retype("End", "jan 5");
    await user.tab();
    expect(status()).toBe("12/20/2027|01/05/2028");
  });

  it.each([
    ["Dec 24, 2026, Dec 28, 2026", "12/24/2026, 12/28/2026"],
    ["Thu, Dec 24, 2026, 28 dec", "12/24/2026, 12/28/2026"],
    ["12/24, 12/28", "12/24/2026, 12/28/2026"],
  ])("reads a list with commas in its dates: %s", async (text, shown) => {
    render(DatePicker, { datePickerType: "multiple" });
    const input = await retype("Start", text);
    await user.tab();
    expect(input).toHaveValue(shown);
  });

  it("follows the order of displayFormat", async () => {
    render(DatePicker, { displayFormat: "j F Y" });
    const input = await retype("Start", "4.11.2027");
    await user.tab();
    expect(input).toHaveValue("4 November 2027");
    expect(status()).toBe("11/04/2027");
  });

  it("leaves every text to a custom `parseDate`", async () => {
    render(DatePicker, { config: { parseDate: () => undefined } });
    const input = await retype("Start", "24 dec");
    await user.tab();
    expect(input).toHaveValue("24 dec");
    expect(input).toBeInvalid();
  });

  it.each([
    ["month", "F Y", "March 207", "March 2027"],
    ["quarter", "\\QQ Y", "Q2 207", "Q2 2027"],
    ["year", "Y", "207", "2027"],
  ] as const)(
    "takes a space and the arrows in a %s",
    async (datePickerType, dateFormat, text, corrected) => {
      render(DatePicker, { datePickerType, config: { dateFormat } });
      const input = await retype("Start", text);
      expect(input).toHaveValue(text);
      await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowRight}2");
      expect(input).toHaveValue(corrected);
      await user.keyboard("{ArrowDown}");
      expect(input).not.toHaveFocus();
    },
  );

  describe("with parseText", () => {
    it.each([
      ["in 2 weeks", "12/16/2026", "Wednesday, in 14 days"],
      ["friday", "12/04/2026", "Friday, in 2 days"],
      [
        "04/11",
        "04/11/2027",
        "Sunday, in 4 months. Or did you mean Nov 4, 2027?",
      ],
    ])("reads %s as %s", async (text, shown, line) => {
      render(DatePicker, {
        config: { readBack: "always", parseText: naturalDate },
      });
      const input = await retype("Start", text);
      await user.tab();
      expect(input).toHaveValue(shown);
      await vi.waitFor(() => expect(readBack(input)).toBe(line));
    });

    it.each(["12/03/2026", "4 dez", "02/30/2027"])(
      "doesn't ask it for %s, nor for `value` and `minDate`",
      async (text) => {
        const parseText = vi.fn();
        render(DatePicker, {
          config: { parseText, minDate: "12/01/2026", locale: "de" },
          value: "12/02/2026",
        });
        await retype("Start", text);
        await user.tab();
        expect(parseText).not.toHaveBeenCalled();
      },
    );

    it("gives it the day and the language, and drops the time", async () => {
      const parseText = vi.fn(() => new Date(2026, 11, 24, 17, 30));
      const onchange = vi.fn();
      render(DatePicker, { config: { parseText, locale: "de" }, onchange });
      const input = await retype("Start", "Heiligabend");
      await user.tab();
      expect(input).toHaveValue("12/24/2026");
      expect(parseText).toHaveBeenCalledWith("Heiligabend", {
        today: new Date(2026, 11, 2),
        locale: "de",
        dateFormat: "m/d/Y",
        firstDayOfWeek: 1,
      });
      expect(onchange.mock.lastCall?.[0].detail.selectedDates).toEqual([
        new Date(2026, 11, 24),
      ]);
    });

    it("keeps a year before 100", async () => {
      render(DatePicker, { config: { parseText: naturalDate } });
      const input = await retype("Start", "2000 years ago");
      await user.tab();
      expect(input).toHaveValue("12/02/0026");
    });

    it("holds its date to the closed days", async () => {
      render(DatePicker, {
        config: {
          parseText: naturalDate,
          disabledDates: [
            { from: "12/14/2026", to: "12/18/2026", reason: "Closed" },
          ],
        },
      });
      const input = await retype("Start", "in 2 weeks");
      await user.tab();
      expect(input).toHaveValue("in 2 weeks");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Closed. The next free day is December 19",
      );
    });

    it("is asked after a custom `parseDate` too", async () => {
      render(DatePicker, {
        config: { parseDate: () => undefined, parseText: naturalDate },
      });
      const input = await retype("Start", "tomorrow");
      await user.tab();
      expect(input).toHaveValue("12/03/2026");
    });

    it("reads words in a list", async () => {
      render(DatePicker, {
        datePickerType: "multiple",
        config: { parseText: naturalDate },
      });
      const input = await retype("Start", "tomorrow, Dec 24, 2026, in 2 weeks");
      await user.tab();
      expect(input).toHaveValue("12/03/2026, 12/24/2026, 12/16/2026");
    });
  });

  it("sets a pasted date on Enter, before the next one submits", async () => {
    render(DatePicker);
    const input = await retype("Start", " ");
    await user.clear(input);
    await fireEvent.input(input, { target: { value: "24 dec 2026" } });
    await user.keyboard("{Enter}");
    expect(status()).toBe("12/24/2026");
    expect(await attemptSubmit()).toBe(true);
  });
});
