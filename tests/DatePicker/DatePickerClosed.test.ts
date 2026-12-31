import { fireEvent, render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import DatePicker from "./DatePickerTyped.test.svelte";

type Config = NonNullable<ComponentProps<DatePicker>["config"]>;

const status = () => screen.getByRole("status").textContent;

/** @param label Replaces the text of the field with this label. */
async function retype(label: string, text: string) {
  const input = await screen.findByLabelText<HTMLInputElement>(label);
  await screen.findByRole("dialog", { hidden: true });
  await user.clear(input);
  await user.type(input, text);
  return input;
}

/** A day of December 2027 in the calendar. */
const december = (day: number) =>
  screen.getByRole("gridcell", {
    name: new RegExp(`December ${day}, 2027`),
  });

afterEach(() => {
  vi.useRealTimers();
});

const MAX = "Enter a date up to December 31, 2027";
const max: Config = { maxDate: "12/31/2027" };

describe("DatePicker typed dates that can't be picked", () => {
  it.each<[string, Config, string]>([
    ["12/21/2028", max, MAX],
    [
      "01/03/2027",
      { minDate: "01/04/2027" },
      "Enter a date from January 4, 2027",
    ],
    [
      "01/03/2027",
      { minDate: "01/04/2027", ...max },
      "Enter a date from January 4, 2027 to December 31, 2027",
    ],
    [
      "01/01/2027",
      { disabledDates: [{ from: "01/01/2027", to: "01/03/2027" }] },
      "This day can't be picked. The next free day is January 4",
    ],
    [
      "01/01/2027",
      { enabledDates: ["01/02/2026"] },
      "This day can't be picked",
    ],
    // The limit says more than a rule beyond it.
    [
      "01/02/2028",
      {
        ...max,
        disabledDates: [{ match: "01/02/2028", reason: "Year-end freeze" }],
      },
      MAX,
    ],
    [
      "21.12.2028",
      { ...max, locale: "de", dateFormat: "d.m.Y", maxDate: "31.12.2027" },
      "Enter a date up to 31. Dezember 2027",
    ],
    [
      "12/21/2028",
      { ...max, dateLimitsText: (from, to) => `${from}|${to}` },
      "undefined|December 31, 2027",
    ],
    [
      "01/01/2027",
      {
        disabledDates: ["01/01/2027"],
        disabledDateText: (reason, next) => `${reason}|${next}`,
      },
      "undefined|January 2",
    ],
  ])("keeps %s with %j", async (text, config, message) => {
    const onchange = vi.fn();
    render(DatePicker, { config, onchange });
    const input = await retype("Start", text);
    await user.tab();

    expect(input).toHaveValue(text);
    expect(screen.getByRole("alert").textContent?.trim()).toBe(message);
    expect(status()).toBe("");
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange.mock.calls[0][0].detail).toEqual({
      selectedDates: [],
      dateStr: "",
    });
  });

  it.each<[Config["datePickerType"], string, Config, string]>([
    [
      "month",
      "01/2028",
      { dateFormat: "m/Y", maxDate: "12/2027" },
      "Enter a date up to December 2027",
    ],
    [
      "month",
      "12/2026",
      { dateFormat: "m/Y", disabledDates: ["12/2026", "01/2027"] },
      "This month can't be picked. The next free month is February 2027",
    ],
    [
      "quarter",
      "10/2026",
      { dateFormat: "m/Y", disabledDates: ["10/2026"] },
      "This quarter can't be picked. The next free quarter is Q1 2027",
    ],
    [
      "year",
      "2026",
      { dateFormat: "Y", disabledDates: ["2026"] },
      "This year can't be picked. The next free year is 2027",
    ],
    [
      "week",
      "12/28/2026",
      { disabledDates: [{ from: "12/27/2026", to: "01/02/2027" }] },
      "This week can't be picked. The next free week is Jan 3 – Jan 9",
    ],
  ])("names a %s", async (datePickerType, text, config, message) => {
    render(DatePicker, { datePickerType, config });
    const input = await retype("Start", text);
    await user.tab();
    expect(input).toHaveValue(text);
    expect(screen.getByRole("alert").textContent?.trim()).toBe(message);
  });

  it.each<[Config["datePickerType"], string, string]>([
    ["month", "m/Y", "03/2027"],
    ["quarter", "m/Y", "01/2027"],
    ["year", "Y", "2027"],
  ])("takes the %s that holds a limit", async (type, dateFormat, text) => {
    render(DatePicker, {
      datePickerType: type,
      config: { dateFormat, minDate: new Date(2027, 2, 10) },
    });
    const input = await retype("Start", text);
    await user.tab();
    expect(input).toBeValid();
    expect(status()).toBe(text);
  });

  it("clears an earlier value, and takes a corrected text", async () => {
    render(DatePicker, { value: "12/02/2027", config: max });
    const input = await retype("Start", "12/21/2028");
    await user.keyboard("{Enter}");
    expect(input).toHaveValue("12/21/2028");
    expect(status()).toBe("");
    expect(await attemptSubmit()).toBe(false);

    await user.type(input, "{Backspace}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).toHaveValue("12/21/202");
    await user.type(input, "9");
    await user.tab();
    expect(input).toHaveValue("12/21/2029");
    expect(screen.getByRole("alert")).toHaveTextContent(MAX);

    await retype("Start", "12/21/2027");
    await user.tab();
    expect(input).toBeValid();
    expect(status()).toBe("12/21/2027");
    expect(await attemptSubmit()).toBe(true);
  });

  it("keeps the other end of a range", async () => {
    render(DatePicker, {
      datePickerType: "range",
      valueFrom: "12/02/2027",
      valueTo: "12/10/2027",
      config: max,
    });
    const end = await retype("End", "01/10/2028");
    await user.tab();
    expect(end).toHaveValue("01/10/2028");
    expect(end).toBeInvalid();
    expect(status()).toBe("12/02/2027|");

    const start = await retype("Start", "12/03/2027");
    await user.tab();
    expect(start).toBeValid();
    expect(end).toHaveValue("01/10/2028");
    expect(status()).toBe("12/03/2027|");
  });

  it("keeps the other days of a list, and adds a pick to them", async () => {
    vi.useFakeTimers({ now: new Date(2027, 11, 1), toFake: ["Date"] });
    const onchange = vi.fn();
    render(DatePicker, { datePickerType: "multiple", config: max, onchange });
    const text = "12/20/2027, 01/10/2028, 12/21/2027";
    const input = await retype("Start", text);
    await user.keyboard("{Enter}");
    expect(input).toHaveValue(text);
    expect(screen.getByRole("alert")).toHaveTextContent(MAX);
    expect(status()).toBe("12/20/2027, 12/21/2027");
    expect(onchange.mock.lastCall?.[0].detail).toEqual({
      selectedDates: [new Date(2027, 11, 20), new Date(2027, 11, 21)],
      dateStr: "12/20/2027, 12/21/2027",
    });
    expect(await attemptSubmit()).toBe(false);

    await user.click(input);
    await user.click(december(22));
    expect(input).toHaveValue("12/20/2027, 12/21/2027, 12/22/2027");
    expect(input).toBeValid();
  });

  it("takes a closed day of a week with an open one", async () => {
    render(DatePicker, {
      datePickerType: "week",
      config: { disabledDates: [{ from: "12/18/2026", to: "01/03/2027" }] },
    });
    const input = await retype("Start", "01/03/2027");
    await user.tab();
    expect(input).toBeValid();
    expect(input).toHaveValue("01/03/2027");
    expect(status()).toBe("01/03/2027");
  });

  describe.each(["soon", "12/21/2028"])("a pick after %s", (text) => {
    beforeEach(() => {
      vi.useFakeTimers({ now: new Date(2027, 11, 1), toFake: ["Date"] });
    });

    const PICKS = {
      "a click": (cell: HTMLElement) => user.click(cell),
      Enter: (cell: HTMLElement) => {
        cell.focus();
        return user.keyboard("{Enter}");
      },
      Space: (cell: HTMLElement) => {
        cell.focus();
        return user.keyboard(" ");
      },
    };

    it.each([
      ["single", "a click", "12/15/2027"],
      ["single", "Enter", "12/15/2027"],
      ["single", "Space", "12/15/2027"],
      ["multiple", "a click", "12/15/2027"],
      ["week", "a click", "12/12/2027"],
    ] as const)("replaces it in a %s with %s", async (type, how, picked) => {
      const onchange = vi.fn();
      render(DatePicker, { datePickerType: type, config: max, onchange });
      const input = await retype("Start", text);
      await user.keyboard("{Enter}");
      expect(input).toBeInvalid();

      await user.click(input);
      await PICKS[how](december(15));
      expect(input).toHaveValue(picked);
      expect(input).toBeValid();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(status()).toBe(picked);
      expect(onchange.mock.lastCall?.[0].detail.dateStr).toBe(picked);
      expect(await attemptSubmit()).toBe(true);
    });

    it("replaces it in the end of a range", async () => {
      render(DatePicker, {
        datePickerType: "range",
        valueFrom: "12/10/2027",
        config: max,
      });
      const end = await retype("End", text);
      await user.keyboard("{Enter}");
      await user.click(end);
      await user.click(december(16));
      expect(end).toHaveValue("12/16/2027");
      expect(end).toBeValid();
      expect(status()).toBe("12/10/2027|12/16/2027");
    });

    it("keeps it in the end while the start is picked", async () => {
      render(DatePicker, { datePickerType: "range", config: max });
      const start = await retype("Start", text);
      const end = await retype("End", text);
      await user.keyboard("{Enter}");
      await user.click(start);
      await user.click(december(15));
      expect(start).toHaveValue("12/15/2027");
      expect(start).toBeValid();
      expect(end).toHaveValue(text);
      expect(end).toBeInvalid();

      await user.click(december(16));
      expect(end).toHaveValue("12/16/2027");
      expect(end).toBeValid();
    });

    it("drops it from the end when that had the focus", async () => {
      render(DatePicker, { datePickerType: "range", config: max });
      const end = await retype("End", text);
      await user.keyboard("{Enter}");
      await user.click(end);
      await user.click(december(16));
      expect(screen.getByLabelText("Start")).toHaveValue("12/16/2027");
      expect(end).toHaveValue("");
      expect(end).toBeValid();
    });
  });

  it("adds days with Shift after a closed day", async () => {
    vi.useFakeTimers({ now: new Date(2027, 11, 1), toFake: ["Date"] });
    render(DatePicker, { datePickerType: "multiple", config: max });
    await screen.findByRole("dialog", { hidden: true });
    const input = screen.getByLabelText("Start");
    await user.click(input);
    await user.click(december(14));
    await user.type(input, ", 12/21/2028{Enter}");
    expect(input).toBeInvalid();
    await user.click(input);
    await user.keyboard("{Shift>}");
    await user.click(december(16));
    await user.keyboard("{/Shift}");
    expect(input).toHaveValue("12/14/2027, 12/15/2027, 12/16/2027");
    expect(input).toBeValid();
  });

  it.each([
    ["month", "m/Y", "02/2028", 11, "12/2027"],
    ["quarter", "\\QQ Y", "Q2 2028", 3, "Q4 2027"],
    ["year", "Y", "2028", undefined, "2027"],
  ] as const)(
    "replaces a closed %s with a pick",
    async (datePickerType, dateFormat, text, cell, picked) => {
      vi.useFakeTimers({ now: new Date(2027, 11, 1), toFake: ["Date"] });
      render(DatePicker, {
        datePickerType,
        config: { dateFormat, maxDate: new Date(2027, 11, 31) },
      });
      const input = await screen.findByLabelText("Start");
      const dialog = await screen.findByRole("dialog", { hidden: true });
      await fireEvent.input(input, { target: { value: text } });
      await fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
      expect(input).toBeInvalid();

      await user.click(input);
      const cells = dialog.querySelectorAll<HTMLElement>(
        ".bx--date-picker__grid-cell",
      );
      const target =
        cell === undefined
          ? [...cells].find((node) => node.textContent === picked)
          : cells[cell];
      assert(target);
      await user.click(target);
      expect(input).toHaveValue(picked);
      expect(input).toBeValid();
      expect(status()).toBe(picked);
    },
  );

  it("keeps the text in displayFormat", async () => {
    render(DatePicker, { displayFormat: "j F Y", config: max });
    const input = await retype("Start", "21 December 2028");
    await user.tab();
    expect(input).toHaveValue("21 December 2028");
    expect(screen.getByRole("alert")).toHaveTextContent(MAX);
    expect(status()).toBe("");
  });

  it("says why the day is closed in a required field", async () => {
    render(DatePicker, { config: max, field: { required: true } });
    expect(await attemptSubmit()).toBe(false);
    await retype("Start", "12/21/2028");
    expect(await attemptSubmit()).toBe(false);
    expect(screen.getByRole("alert")).toHaveTextContent(MAX);
  });

  it("empties the field with the clear button", async () => {
    render(DatePicker, { config: { ...max, clearable: true } });
    const input = await retype("Start", "12/21/2028");
    expect(await attemptSubmit()).toBe(false);
    await user.click(screen.getByRole("button", { name: "Clear date" }));
    expect(input).toHaveValue("");
    expect(input).toBeValid();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each<[Config["datePickerType"], string]>([
    ["single", ""],
    ["range", "|"],
  ])("empties a %s from code, without a change", async (type, empty) => {
    const onchange = vi.fn();
    const { component } = render(DatePicker, {
      datePickerType: type,
      valueFrom: "12/02/2027",
      config: max,
      onchange,
    });
    const label = type === "range" ? "End" : "Start";
    const input = await retype(label, "12/21/2028");
    await user.tab();
    onchange.mockClear();

    component.calendar?.clear();
    await vi.waitFor(() => expect(input).toHaveValue(""));
    expect(input).toBeValid();
    expect(screen.getByLabelText("Start")).toHaveValue("");
    expect(status()).toBe(empty);
    expect(onchange).not.toHaveBeenCalled();
  });

  it("empties the field on a form reset", async () => {
    render(DatePicker, { config: max });
    const input = await retype("Start", "12/21/2028");
    await user.tab();
    await resetForm();
    await vi.waitFor(() => expect(input).toHaveValue(""));
    expect(input).toBeValid();
  });

  it("shows the message of the app before its own", async () => {
    render(DatePicker, {
      config: max,
      field: { invalid: true, invalidText: "The freeze ends in 2027" },
    });
    await retype("Start", "12/21/2028");
    await user.tab();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The freeze ends in 2027",
    );
  });

  it("takes the same text once the day is open", async () => {
    const { rerender } = render(DatePicker, { config: max });
    const input = await retype("Start", "12/21/2028");
    await user.tab();
    await rerender({ config: { maxDate: "12/31/2028" } });
    await user.type(input, "{Enter}");
    expect(input).toBeValid();
    expect(status()).toBe("12/21/2028");
  });
});
