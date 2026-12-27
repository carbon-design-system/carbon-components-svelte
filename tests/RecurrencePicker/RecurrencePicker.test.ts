import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import RecurrencePicker from "./RecurrencePicker.test.svelte";

const mount = (props: Record<string, unknown> = {}) =>
  render(RecurrencePicker, { props });
const bound = () => screen.getByTestId("bound").textContent;
const select = (name: string | RegExp) =>
  screen.getByRole<HTMLSelectElement>("combobox", { name });
const chosen = (name: string | RegExp) =>
  select(name).selectedOptions[0].textContent;
const options = (name: string | RegExp) =>
  within(select(name))
    .getAllByRole("option")
    .map((option) => option.textContent);
const days = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((button) => button.getAttribute("aria-label"));
const dates = () =>
  within(screen.getByRole("list", { name: "Next dates" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/\s+/g, " ").trim());
const inFreeze = (date: Date) =>
  date >= new Date(2026, 11, 18) && date <= new Date(2027, 0, 3)
    ? "Freeze"
    : undefined;

describe("RecurrencePicker", () => {
  it("offers the usual rules, made from the start date", () => {
    mount();

    expect(chosen("Repeats")).toBe("Doesn't repeat");
    expect(options("Repeats")).toEqual([
      "Doesn't repeat",
      "Every day",
      "Every weekday, Monday to Friday",
      "Every week on Tuesday",
      "Every month on the second Tuesday",
      "Every year on December 8",
      "Custom",
    ]);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([
    ["Every day", "FREQ=DAILY"],
    ["Every weekday, Monday to Friday", "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"],
    ["Every week on Tuesday", "FREQ=WEEKLY;BYDAY=TU"],
    ["Every month on the second Tuesday", "FREQ=MONTHLY;BYDAY=2TU"],
    ["Every year on December 8", "FREQ=YEARLY"],
  ])("writes and reads back %s", async (label, rule) => {
    const { rerender } = mount();

    await user.selectOptions(select("Repeats"), label);
    expect(bound()).toBe(rule);
    expect(screen.getByRole("status")).toHaveTextContent(label);

    await rerender({ value: "" });
    expect(chosen("Repeats")).toBe("Doesn't repeat");
    await rerender({ value: `${rule};COUNT=3` });
    expect(chosen("Repeats")).toBe(label);
    expect(chosen("Ends")).toBe("After some times");
  });

  it("offers a fifth weekday as the last one", () => {
    mount({ startDate: new Date(2026, 11, 29) });

    expect(options("Repeats")).toContain("Every month on the last Tuesday");
  });

  it("offers only rules that need no start date without one", () => {
    mount({ startDate: null, value: "FREQ=DAILY" });

    expect(options("Repeats")).toEqual([
      "Doesn't repeat",
      "Every day",
      "Every weekday, Monday to Friday",
      "Custom",
    ]);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("moves a usual rule with the start date, and leaves a custom one", async () => {
    const onChange = vi.fn();
    const { rerender } = mount({ value: "FREQ=MONTHLY;BYDAY=2TU", onChange });

    await rerender({ startDate: new Date(2026, 11, 16) });
    expect(bound()).toBe("FREQ=MONTHLY;BYDAY=3WE");
    expect(chosen("Repeats")).toBe("Every month on the third Wednesday");
    expect(onChange).toHaveBeenCalledTimes(1);

    await rerender({ value: "FREQ=WEEKLY;BYDAY=MO,TH" });
    await rerender({ startDate: new Date(2026, 11, 18) });
    expect(bound()).toBe("FREQ=WEEKLY;BYDAY=MO,TH");
    expect(chosen("Repeats")).toBe("Custom");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("starts the custom fields with the rule that was on", async () => {
    const onChange = vi.fn();
    mount({ value: "FREQ=WEEKLY;BYDAY=TU;COUNT=4", onChange });
    expect(screen.queryByRole("group", { name: "Custom" })).toBeNull();

    await user.selectOptions(select("Repeats"), "Custom");

    expect(screen.getByRole("group", { name: "Custom" })).toBeInTheDocument();
    expect(chosen("Unit")).toBe("week");
    expect(days()).toEqual(["Tuesday"]);
    expect(bound()).toBe("FREQ=WEEKLY;BYDAY=TU;COUNT=4");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("starts from a week on the start date's weekday with no rule on", async () => {
    mount();

    await user.selectOptions(select("Repeats"), "Custom");

    expect(bound()).toBe("FREQ=WEEKLY;BYDAY=TU");
    expect(chosen("Repeats")).toBe("Custom");
  });

  it("adds weekdays and keeps one pressed", async () => {
    mount({ value: "FREQ=WEEKLY;BYDAY=MO" });

    await user.click(screen.getByRole("button", { name: "Thursday" }));
    expect(bound()).toBe("FREQ=WEEKLY;BYDAY=MO,TH");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Every week on Monday and Thursday",
    );

    await user.click(screen.getByRole("button", { name: "Monday" }));
    await user.click(screen.getByRole("button", { name: "Thursday" }));
    expect(bound()).toBe("FREQ=WEEKLY;BYDAY=TH");
  });

  it("writes the week start of the locale, and keeps the one a rule has", async () => {
    const { rerender } = mount({ value: "FREQ=WEEKLY;BYDAY=MO,TH" });

    await user.clear(screen.getByRole("textbox", { name: "Every" }));
    await user.type(screen.getByRole("textbox", { name: "Every" }), "2");
    await user.tab();
    // en weeks start on Sunday, and Monday is the RFC default.
    expect(bound()).toBe("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;WKST=SU");
    expect(chosen("Unit")).toBe("weeks");

    await rerender({ value: "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH" });
    await user.click(screen.getByRole("button", { name: "Friday" }));
    expect(bound()).toBe("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH,FR");
  });

  // 0 is Sunday. The first day of the week comes from the locale's region.
  it.each([
    ["en-US", [0, 1, 2, 3, 4, 5, 6]],
    ["de", [1, 2, 3, 4, 5, 6, 0]],
    ["ar-EG", [6, 0, 1, 2, 3, 4, 5]],
  ])("starts the weekday buttons on the first day of %s", (locale, order) => {
    mount({ fieldProps: { locale }, value: "FREQ=WEEKLY;BYDAY=MO" });

    const weekday = new Intl.DateTimeFormat(locale, {
      weekday: "long",
      timeZone: "UTC",
    });
    const names = within(screen.getByRole("toolbar"))
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    // 2023-01-01 was a Sunday.
    expect(names).toEqual(
      order.map((day) => weekday.format(new Date(Date.UTC(2023, 0, 1 + day)))),
    );
  });

  it("offers the monthly patterns of the start date", async () => {
    mount({ value: "FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=8" });

    expect(options("On")).toEqual([
      "Day 8",
      "The second Tuesday",
      "The last day of the month",
    ]);

    await user.selectOptions(select("On"), "The second Tuesday");
    expect(bound()).toBe("FREQ=MONTHLY;INTERVAL=2;BYDAY=2TU");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Every 2 months on the second Tuesday",
    );
  });

  it("keeps what a rule says that has no field, when another field changes", async () => {
    const { rerender } = mount({ value: "FREQ=MONTHLY;BYMONTHDAY=1,15" });
    expect(chosen("On")).toBe("Day 1 and Day 15");
    await user.selectOptions(select("Ends"), "After some times");
    expect(bound()).toBe("FREQ=MONTHLY;BYMONTHDAY=1,15;COUNT=10");

    await rerender({ value: "FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU" });
    await user.selectOptions(select("Ends"), "After some times");
    expect(bound()).toBe("FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU;COUNT=10");
  });

  it("says that a day 31 skips months, and offers the last day", async () => {
    mount({
      startDate: new Date(2026, 11, 31),
      value: "FREQ=MONTHLY;BYMONTHDAY=31",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Months without a day 31 are skipped.",
    );
    expect(dates()).toContain("Wed, Mar 31, 2027");
    expect(dates()).not.toContain("Sun, Feb 28, 2027");

    await user.click(
      screen.getByRole("button", { name: "Use the last day of the month" }),
    );

    expect(bound()).toBe("FREQ=MONTHLY;BYMONTHDAY=-1");
    expect(dates()).toContain("Sun, Feb 28, 2027");
    expect(screen.queryByText(/are skipped/)).toBeNull();
  });

  it("says that February 29 skips years", () => {
    mount({ startDate: new Date(2028, 1, 29), value: "FREQ=YEARLY" });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Years without a February 29 are skipped.",
    );
  });

  it("ends after a number of times", async () => {
    mount({ value: "FREQ=DAILY" });

    await user.selectOptions(select("Ends"), "After some times");
    expect(bound()).toBe("FREQ=DAILY;COUNT=10");
    await user.clear(screen.getByRole("textbox", { name: "Times" }));
    await user.type(screen.getByRole("textbox", { name: "Times" }), "4");
    await user.tab();

    expect(bound()).toBe("FREQ=DAILY;COUNT=4");
    expect(dates()).toEqual([
      "Tue, Dec 8",
      "Wed, Dec 9",
      "Thu, Dec 10",
      "Fri, Dec 11",
    ]);
  });

  it("ends on a date a week after the start, and shows it in the summary", async () => {
    mount({ value: "FREQ=DAILY" });

    await user.selectOptions(select("Ends"), "On a day");

    expect(bound()).toBe("FREQ=DAILY;UNTIL=20261215");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Every day, until Dec 15, 2026",
    );
  });

  it("keeps a rule it cannot edit, and says so", async () => {
    mount({ value: "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" });

    expect(chosen("Repeats")).toBe("Another rule");
    expect(select("Repeats")).toHaveAccessibleDescription(
      "This rule can't be edited here. Choose one to replace it.",
    );
    expect(bound()).toBe("FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR");

    await user.selectOptions(select("Repeats"), "Every day");
    expect(bound()).toBe("FREQ=DAILY");
    expect(options("Repeats")).not.toContain("Another rule");
  });

  it("lists five dates and whether more follow", async () => {
    const { rerender } = mount({ value: "FREQ=WEEKLY;BYDAY=TU" });

    expect(dates()).toEqual([
      "Tue, Dec 8",
      "Tue, Dec 15",
      "Tue, Dec 22",
      "Tue, Dec 29",
      "Tue, Jan 5, 2027",
      "and so on",
    ]);

    await rerender({ value: "FREQ=WEEKLY;BYDAY=TU;COUNT=5" });
    expect(dates()).toHaveLength(5);

    await rerender({ value: "FREQ=DAILY;UNTIL=20261101" });
    expect(dates()).toEqual(["No dates"]);
  });

  it("says why a date is left out, and asks once what to do with them", async () => {
    const onChange = vi.fn();
    mount({
      value: "FREQ=WEEKLY;BYDAY=TU",
      onChange,
      fieldProps: { disabledReason: inFreeze },
    });

    expect(dates().slice(1, 5)).toEqual([
      "Tue, Dec 15",
      "Tue, Dec 22 Left out: Freeze",
      "Tue, Dec 29 Left out: Freeze",
      "Tue, Jan 5, 2027",
    ]);

    await user.selectOptions(
      select("When a date can't be used"),
      "Use the next free day",
    );

    expect(screen.getByTestId("action")).toHaveTextContent("next");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toMatchObject({
      value: "FREQ=WEEKLY;BYDAY=TU",
      disabledAction: "next",
    });
    expect(dates().slice(2, 4)).toEqual([
      "Mon, Jan 4, 2027 Moved from Tue, Dec 22: Freeze",
      "Tue, Dec 29 Left out: Mon, Jan 4, 2027 already has a date",
    ]);
  });

  it("doesn't ask when every date can be used", () => {
    mount({
      value: "FREQ=WEEKLY;BYDAY=TU;COUNT=2",
      fieldProps: { disabledReason: inFreeze },
    });

    expect(
      screen.queryByRole("combobox", { name: /can't be used/ }),
    ).toBeNull();
  });

  it("shows the note of a date", () => {
    mount({
      value: "FREQ=DAILY;COUNT=2",
      fieldProps: {
        dayNote: (date: Date) =>
          date.getDate() === 9
            ? { text: "Payroll runs", kind: "warning" }
            : "Quiet",
      },
    });

    expect(dates()).toEqual(["Tue, Dec 8 Quiet", "Wed, Dec 9 Payroll runs"]);
  });

  it("writes the usual rules and the sentence through summaryText", () => {
    mount({
      value: "FREQ=WEEKLY;BYDAY=TU",
      fieldProps: {
        locale: "de",
        text: { repeats: "Wiederholen" },
        summaryText: (
          rule: { freq: string },
          { format }: { format: { weekday: (d: "TU") => string } },
        ) =>
          rule.freq === "WEEKLY"
            ? `Jede Woche am ${format.weekday("TU")}`
            : rule.freq,
      },
    });

    expect(chosen("Wiederholen")).toBe("Jede Woche am Dienstag");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Jede Woche am Dienstag",
    );
  });

  it("reports a change once, with the rule", async () => {
    const onChange = vi.fn();
    mount({ onChange });

    await user.selectOptions(select("Repeats"), "Every day");

    expect(onChange.mock.calls).toEqual([
      [
        {
          value: "FREQ=DAILY",
          rule: { freq: "DAILY", interval: 1 },
          disabledAction: "skip",
        },
      ],
    ]);
  });

  it("disables every control", () => {
    mount({
      value: "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU",
      fieldProps: { disabled: true, disabledReason: inFreeze },
    });

    for (const control of [
      ...screen.getAllByRole("combobox"),
      ...screen.getAllByRole("textbox"),
      ...screen.getAllByRole("button"),
    ]) {
      expect(control).toBeDisabled();
    }
  });
});
