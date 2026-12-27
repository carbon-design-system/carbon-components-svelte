// @vitest-environment node
import CountryPicker from "carbon-components-svelte/CountryPicker/CountryPicker.svelte";
import LanguagePicker from "carbon-components-svelte/LanguagePicker/LanguagePicker.svelte";
import TimezonePicker from "carbon-components-svelte/TimezonePicker/TimezonePicker.svelte";
import { renderSSR } from "../utils/ssr";

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * A server in another zone and locale than the user's. Nothing the pickers
 * render may follow it, or the server HTML and the first client paint would
 * differ and hydration would not repair the attribute.
 */
function onServerIn(locale: string, timeZone: string) {
  const resolved = Intl.DateTimeFormat.prototype.resolvedOptions;
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockImplementation(
    function (this: Intl.DateTimeFormat) {
      return { ...resolved.call(this), locale, timeZone };
    },
  );
}

describe.each([
  {
    name: "CountryPicker",
    Picker: CountryPicker,
    value: "CH",
    props: { locale: "de" },
    text: /^Schweiz$/,
  },
  {
    name: "LanguagePicker",
    Picker: LanguagePicker,
    value: "pt-BR",
    props: { locale: "es", variants: true },
    // ICU versions differ on the casing of the first letter.
    text: /^portugués \(brasil\)$/i,
  },
  {
    name: "TimezonePicker",
    Picker: TimezonePicker,
    value: "America/Los_Angeles",
    props: { locale: "fr" },
    text: /^Los Angeles$/,
  },
])("$name on the server", ({ Picker, value, props, text }) => {
  const render = (more: object = { value }) =>
    renderSSR(Picker, { labelText: "Field", detect: true, ...props, ...more });

  it("writes the selected name from `locale`, with the menu closed", () => {
    const { document } = render();

    expect(document.querySelector("input")?.getAttribute("value")).toMatch(
      text,
    );
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
  });

  it("does not follow the server's own locale or time zone", () => {
    const { html: here } = render();
    onServerIn("ja-JP", "Asia/Tokyo");
    const { html: there } = render();

    expect(there).toBe(here);
  });

  it("posts the code from a hidden input", () => {
    const { document } = render({ value, name: "field" });

    const hidden = document.querySelector('input[name="field"]');
    expect(hidden?.getAttribute("type")).toBe("hidden");
    expect(hidden?.getAttribute("value")).toBe(value);
  });

  it("leaves the field empty when detecting, so the guess arrives after mount", () => {
    onServerIn("en-US", "Asia/Tokyo");
    const { document } = render({});

    expect(document.querySelector("input")?.getAttribute("value") ?? "").toBe(
      "",
    );
  });
});
