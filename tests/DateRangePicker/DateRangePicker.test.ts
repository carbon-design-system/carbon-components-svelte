import { render, screen, within } from "@testing-library/svelte";
import { datePresets } from "../../src/DateRangePicker/date-presets.js";
import { user } from "../utils/user";
import DateRangePicker from "./DateRangePicker.test.svelte";

const presets = [
  { id: "last-30", label: "Last 30 days", value: datePresets.lastDays(30) },
  { id: "today", label: "Today", value: datePresets.today },
];

const field = () => screen.getByRole("button", { name: /^Period / });
const dialog = () => screen.getByRole("dialog", { name: "Period" });
const button = (name: string) => within(dialog()).getByRole("button", { name });
const input = (name: string | RegExp) => within(dialog()).getByLabelText(name);
const value = () => JSON.parse(screen.getByTestId("value").textContent ?? "");

async function open() {
  await user.click(field());
  await vi.waitFor(() => expect(input("From")).toBeInTheDocument());
}

async function type(name: string | RegExp, text: string) {
  await user.clear(input(name));
  await user.type(input(name), `${text}{Enter}`);
}

describe("DateRangePicker", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 2, 14) });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("says the name and the days, and counts them from today", async () => {
    render(DateRangePicker, { presets, value: { preset: "last-30" } });
    expect(field()).toHaveTextContent(/Last 30 days\s*Nov 3\s–\sDec 2, 2026/);
    expect(screen.getByTestId("from")).toHaveTextContent("Tue Nov 03 2026");

    vi.setSystemTime(new Date(2026, 11, 3, 9));
    await open();
    expect(field()).toHaveTextContent(/Nov 4\s–\sDec 3, 2026/);
    expect(screen.getByTestId("to")).toHaveTextContent("Thu Dec 03 2026");
    expect(input("From")).toHaveValue("11/04/2026");
    expect(value()).toEqual({ preset: "last-30" });
  });

  it("changes nothing before Apply", async () => {
    const onchange = vi.fn();
    render(DateRangePicker, {
      presets,
      value: { preset: "last-30" },
      onchange,
    });
    await open();
    expect(button("Last 30 days")).toHaveFocus();

    await user.click(button("Today"));
    expect(input("From")).toHaveValue("12/02/2026");
    expect(value()).toEqual({ preset: "last-30" });

    await user.click(button("Cancel"));
    expect(screen.queryByLabelText("From")).not.toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect(onchange).not.toHaveBeenCalled();

    await open();
    expect(button("Last 30 days")).toHaveAttribute("aria-pressed", "true");
    await user.click(button("Today"));
    await user.click(button("Apply"));
    expect(value()).toEqual({ preset: "today" });
    expect(field()).toHaveFocus();
    expect(onchange).toHaveBeenCalledExactlyOnceWith({
      value: { preset: "today" },
      from: new Date(2026, 11, 2),
      to: new Date(2026, 11, 2),
      compare: false,
      before: null,
    });
  });

  it("turns to Custom, and to two days, when a date is typed", async () => {
    render(DateRangePicker, { presets, value: { preset: "last-30" } });
    await open();
    await type("From", "11/10/2026");
    expect(button("Custom")).toHaveAttribute("aria-pressed", "true");
    expect(button("Last 30 days")).toHaveAttribute("aria-pressed", "false");

    await user.click(button("Apply"));
    expect(value()).toEqual({ from: "2026-11-10", to: "2026-12-02" });
    expect(field()).toHaveAccessibleName(/^Period Nov 10\s–\sDec 2, 2026$/);
  });

  it("closes on Escape without a change, and an outer handler doesn't hear it", async () => {
    const outer = vi.fn();
    window.addEventListener("keydown", outer);
    render(DateRangePicker, { presets, value: { preset: "last-30" } });
    await open();
    await user.click(button("Today"));
    outer.mockClear();
    await user.keyboard("{Escape}");
    window.removeEventListener("keydown", outer);

    expect(screen.queryByLabelText("From")).not.toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect(value()).toEqual({ preset: "last-30" });
    expect(outer).not.toHaveBeenCalled();
  });

  it("says the limit, and doesn't apply a longer range", async () => {
    render(DateRangePicker, {
      presets,
      maxRangeDays: 7,
      value: { from: "2026-11-30", to: "2026-12-02" },
    });
    await open();
    expect(button("Last 30 days")).toBeDisabled();
    expect(within(dialog()).getByRole("status")).toHaveTextContent("3 days");
    await type("To, 7 days at most", "12/20/2026");
    expect(input("To, 7 days at most")).toBeInvalid();
    expect(button("Apply")).toBeDisabled();
  });

  it("asks for the first day, then the last", async () => {
    render(DateRangePicker, { maxRangeDays: 7 });
    expect(field()).toHaveTextContent("Choose dates");
    await open();
    const status = within(dialog()).getByRole("status");
    expect(status).toHaveTextContent("Choose the first day");
    expect(button("Apply")).toBeDisabled();
    await user.click(
      within(dialog()).getByRole("gridcell", { name: /December 1, 2026/ }),
    );
    expect(status).toHaveTextContent("Choose the last day, 7 days at most");
  });

  it("compares with as many days before", async () => {
    const onchange = vi.fn();
    render(DateRangePicker, {
      presets,
      comparable: true,
      value: { preset: "last-30" },
      onchange,
    });
    await open();
    await user.click(
      screen.getByRole("checkbox", { name: "Compare with the 30 days before" }),
    );
    expect(dialog()).toHaveTextContent(/Oct 4\s–\sNov 2, 2026/);
    await user.click(button("Apply"));
    expect(onchange).toHaveBeenCalledWith(
      expect.objectContaining({
        compare: true,
        before: { from: new Date(2026, 9, 4), to: new Date(2026, 10, 2) },
      }),
    );
  });

  it("is empty for a named range that isn't in the list", () => {
    render(DateRangePicker, { presets, value: { preset: "gone" } });
    expect(field()).toHaveTextContent("Choose dates");
  });
});
