import { render, screen } from "@testing-library/svelte";
import RelativeTime from "carbon-components-svelte/RelativeTime/RelativeTime.svelte";
import { tick } from "svelte";
import { writable } from "svelte/store";
import type { LocaleContext as Settings } from "../../src/utils/locale-context.js";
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
