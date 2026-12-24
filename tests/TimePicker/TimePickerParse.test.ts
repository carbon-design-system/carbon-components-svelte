import { render, screen, within } from "@testing-library/svelte";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import TimePickerParse from "./TimePickerParse.test.svelte";

const starts = () => screen.getByRole("combobox", { name: "Starts" });
const ends = () => screen.getByRole("combobox", { name: "Ends" });
const values = () => screen.getByRole("status");

async function type(field: HTMLElement, text: string) {
  await user.clear(field);
  await user.type(field, text);
  await user.tab();
}

describe("TimePicker parse", () => {
  it("reads the text when the field is left, and shows it in the locale", async () => {
    const onChange = vi.fn();
    const { rerender } = render(TimePickerParse, { props: { onChange } });

    expect(starts()).toHaveValue("2:00 AM");
    await type(starts(), "1430");

    expect(starts()).toHaveValue("2:30 PM");
    expect(values()).toHaveTextContent("14:30");
    expect(onChange.mock.calls).toEqual([[["14:30", ""]]]);

    await rerender({ locale: "de" });
    expect(starts()).toHaveValue("14:30");
  });

  it("keeps a text that isn't a time, with an error", async () => {
    render(TimePickerParse);

    await type(starts(), "soon");

    expect(starts()).toHaveValue("soon");
    expect(starts()).toBeInvalid();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a time like 9:30 AM",
    );
    expect(values()).not.toHaveTextContent("02:00");

    await type(starts(), "9");
    expect(starts()).toHaveValue("9:00 AM");
    expect(starts()).toBeValid();
  });

  it("says why a time is out of range, and doesn't submit it", async () => {
    const onSubmit = vi.fn();
    render(TimePickerParse, {
      props: { starts: "20:30", min: "20:00", max: "04:00", onSubmit },
    });

    await type(starts(), "2pm");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a time from 8:00 PM to 4:00 AM",
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();

    await type(starts(), "2am");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit.mock.calls[0][0].get("starts")).toBe("02:00");
  });

  it("opens the list at 9:00, and picks with the keyboard", async () => {
    render(TimePickerParse, { props: { starts: "" } });

    await user.click(starts());
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await user.keyboard("{ArrowDown}");
    expect(starts()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "9:00 AM" }).id,
    );

    await user.keyboard("{ArrowDown}{Enter}");
    expect(starts()).toHaveValue("9:30 AM");
    expect(values()).toHaveTextContent("09:30");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("takes the typed minute, not the row next to it", async () => {
    render(TimePickerParse);

    await user.click(starts());
    await user.keyboard("{ArrowDown}");
    await user.clear(starts());
    await user.type(starts(), "9:10{Enter}");

    expect(starts()).toHaveValue("9:10 AM");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes only the list with Escape", async () => {
    const onKeydown = vi.fn();
    render(TimePickerParse);
    document.addEventListener("keydown", onKeydown);

    await user.click(starts());
    await user.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onKeydown).toHaveBeenCalledTimes(1);

    document.removeEventListener("keydown", onKeydown);
  });

  it("says how long it takes, and moves the end with the start", async () => {
    render(TimePickerParse);

    await user.click(ends());
    await user.keyboard("{ArrowDown}");
    const options = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(options[0]).toHaveTextContent("2:30 AM 30 min");
    await user.click(options[2]);
    expect(ends()).toHaveValue("3:30 AM");
    expect(ends()).toHaveAccessibleDescription("1 h 30 min");

    await type(starts(), "11pm");
    expect(ends()).toHaveValue("12:30 AM");
    expect(ends()).toHaveAccessibleDescription("1 h 30 min, ends the next day");
    expect(values()).toHaveTextContent("23:00 00:30");
  });

  it("follows the field when the form resets", async () => {
    render(TimePickerParse);

    await type(starts(), "soon");
    await resetForm();

    expect(starts()).toHaveValue("");
    expect(starts()).toBeValid();
  });

  it("keeps an end that the app sets with the start", async () => {
    const { rerender } = render(TimePickerParse, {
      props: { ends: "03:00" },
    });

    await rerender({ starts: "08:00", ends: "10:00" });

    expect(ends()).toHaveValue("10:00 AM");
  });
});
