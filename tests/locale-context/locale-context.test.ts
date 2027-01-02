import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import CountryPicker from "carbon-components-svelte/CountryPicker/CountryPicker.svelte";
import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import LanguagePicker from "carbon-components-svelte/LanguagePicker/LanguagePicker.svelte";
import MonthCalendar from "carbon-components-svelte/MonthCalendar/MonthCalendar.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
import NumberRangeInput from "carbon-components-svelte/NumberRangeInput/NumberRangeInput.svelte";
import RelativeTime from "carbon-components-svelte/RelativeTime/RelativeTime.svelte";
import TimezonePicker from "carbon-components-svelte/TimezonePicker/TimezonePicker.svelte";
import HeaderSwitcher from "carbon-components-svelte/UIShell/HeaderSwitcher.svelte";
import { type ComponentType, tick } from "svelte";
import { writable } from "svelte/store";
import type { LocaleContext as Settings } from "../../src/utils/locale-context.js";
import { matchWords } from "../../src/utils/match-words.js";
import LocaleContext from "./LocaleContext.test.svelte";
import NestedLocale from "./NestedLocale.test.svelte";

const NOON = Date.UTC(2026, 10, 6, 12);
const time = (titleFormatOptions?: Intl.DateTimeFormatOptions) => ({
  component: RelativeTime,
  props: {
    date: NOON,
    now: NOON + 3 * 3_600_000,
    titleFormatOptions: titleFormatOptions ?? { timeStyle: "short" },
  },
});

describe("setLocaleContext", () => {
  it("follows a store", async () => {
    const settings = writable<Settings>({ locale: "de", timeZone: "UTC" });
    render(LocaleContext, { props: { settings, ...time() } });
    expect(screen.getByText("vor 3 Stunden")).toHaveAttribute("title", "12:00");

    settings.set({ locale: "fr", timeZone: "Asia/Tokyo" });
    await tick();
    expect(screen.getByText("il y a 3 heures")).toHaveAttribute(
      "title",
      "21:00",
    );
  });

  it("keeps the outer values that a nested call doesn't name", () => {
    render(NestedLocale, { props: { settings: { locale: "fr" }, ...time() } });
    expect(screen.getByText("il y a 3 heures")).toHaveAttribute(
      "title",
      "21:00",
    );
  });

  it("gives way to a time zone in the format options", () => {
    const settings = { locale: "de", timeZone: "Asia/Tokyo" };
    const options = { timeStyle: "short", timeZone: "UTC" } as const;
    render(LocaleContext, { props: { settings, ...time(options) } });
    expect(screen.getByText("vor 3 Stunden")).toHaveAttribute("title", "12:00");
  });
});

describe("number fields and the locale context", () => {
  const fields = (component: unknown, value: unknown, own: object) => {
    const props = { labelText: "Size", value, ...own };
    render(LocaleContext, {
      props: {
        component: component as typeof NumberInput,
        settings: { locale: "de" },
        props,
      },
    });
    return screen
      .getAllByRole<HTMLInputElement>("textbox")
      .map((input) => input.value);
  };

  it.each([
    ["the context's locale, without grouping", {}, "1234,5"],
    ["its own locale, with grouping", { locale: "de" }, "1.234,5"],
    ["its own format", { formatOptions: { useGrouping: true } }, "1.234,5"],
    ["a currency", { currency: "EUR" }, "1.234,50"],
  ])("use %s", (_, own, text) => {
    expect(fields(NumberInput, 1234.5, own)).toEqual([text]);
  });

  it("reads a typed number in the context's locale", async () => {
    fields(NumberInput, null, { step: 0.5 });
    const input = screen.getByRole<HTMLInputElement>("textbox");
    await fireEvent.input(input, { target: { value: "1.234,5" } });
    await fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("1235");
  });

  it.each([
    ["the context's locale, without grouping", {}, ["1234,5", "2345,5"]],
    ["its own locale, with grouping", { locale: "de" }, ["1.234,5", "2.345,5"]],
  ])("of a range use %s", (_, own, texts) => {
    expect(fields(NumberRangeInput, [1234.5, 2345.5], own)).toEqual(texts);
  });
});

describe("the number of results and the locale context", () => {
  const items = ["Ahus", "Arko", "Visby"].map((text) => ({ id: text, text }));

  it.each<[string, ComponentType, object]>([
    ["ComboBox", ComboBox, { items, open: true, typeahead: true }],
    ["CountryPicker", CountryPicker, { open: true, flag: "none" }],
    ["Dropdown", Dropdown, { items, open: true, search: matchWords }],
    [
      "HeaderSwitcher",
      HeaderSwitcher,
      { items, isOpen: true, search: matchWords, searchThreshold: 1 },
    ],
    ["LanguagePicker", LanguagePicker, { open: true }],
    ["MultiSelect", MultiSelect, { items, open: true, filterable: true }],
    ["TimezonePicker", TimezonePicker, { open: true }],
  ])("%s writes it in the locale", async (_, component, own) => {
    const filterResultsText = (_count: number, locale?: string) =>
      `written in ${locale}`;
    render(LocaleContext, {
      props: {
        component,
        settings: { locale: "de" },
        props: { labelText: "Port", ...own, filterResultsText },
      },
    });
    await tick();
    const input = document.querySelector("input:not([type=hidden])");
    assert(input);
    await fireEvent.input(input, { target: { value: "a" } });
    await waitFor(
      () => expect(document.body).toHaveTextContent("written in de"),
      { timeout: 3000 },
    );
  });
});

describe("the digits of the locale context", () => {
  const LATIN_DIGIT = /\d/;
  const settings = { locale: "ar-EG" };

  it("write the days of MonthCalendar and what has no room", () => {
    const items = ["a", "b", "c", "d"].map((id) => ({
      id,
      text: id,
      start: "2027-03-08",
    }));
    const props = { month: "2027-03", today: "2027-03-10", items };
    const { container } = render(LocaleContext, {
      props: { component: MonthCalendar, settings, props },
    });
    expect(container).toHaveTextContent("٣١");
    expect(container).toHaveTextContent("+٢");
    expect(container.textContent).not.toMatch(LATIN_DIGIT);
  });
});
