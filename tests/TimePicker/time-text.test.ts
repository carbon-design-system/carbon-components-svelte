// @vitest-environment node
import {
  formatTime,
  isInRange,
  listTimes,
  parseTime,
  toMinutes,
  toValue,
} from "carbon-components-svelte/TimePicker/time-text.js";

function read(text: string, locale = "en") {
  const minutes = parseTime(text, locale);
  return minutes === undefined ? undefined : toValue(minutes);
}

describe("time text", () => {
  it.each([
    ["9", "09:00"],
    ["930", "09:30"],
    ["1430", "14:30"],
    ["9:30", "09:30"],
    ["9.30", "09:30"],
    ["9 30", "09:30"],
    ["2pm", "14:00"],
    ["2 p", "14:00"],
    ["2:30 p.m.", "14:30"],
    ["12 am", "00:00"],
    ["12pm", "12:00"],
    ["14:30 PM", "14:30"],
    ["14h30", "14:30"],
    ["14h", "14:00"],
    ["14:30 Uhr", "14:30"],
    ["14:30:15", "14:30"],
    ["24:00", "00:00"],
    ["Noon", "12:00"],
    ["midnight", "00:00"],
  ])("reads %s as %s", (text, value) => {
    expect(read(text)).toBe(value);
  });

  it.each(["", "soon", "25", "9:5", "960", "14 am", "9:30:99", "12345"])(
    "doesn't read %s",
    (text) => {
      expect(read(text)).toBeUndefined();
    },
  );

  it.each(["en", "de", "fr", "ko", "ar-EG", "hi", "ja", "zh-TW", "fa", "bg"])(
    "reads what it writes in %s",
    (locale) => {
      for (const value of ["00:05", "09:30", "12:00", "14:30", "23:59"]) {
        const text = formatTime(toMinutes(value) ?? -1, locale);
        expect([text, read(text, locale)]).toEqual([text, value]);
      }
    },
  );

  it("reads the digits of the language where the locale writes Latin ones", () => {
    expect(read("٢:٣٠ م", "ar-EG-u-nu-latn")).toBe("14:30");
  });

  it.each([
    ["en-GB", "02:00"],
    ["es", "2:00"],
    ["en", "2:00 AM"],
  ])("pads the hour as %s does", (locale, text) => {
    expect(formatTime(120, locale)).toBe(text);
  });

  it("lists the times from min to max, over midnight too", () => {
    const list = (options: Parameters<typeof listTimes>[0]) =>
      listTimes(options).map(toValue);

    expect(list({ step: 30 })).toHaveLength(48);
    expect(list({ step: 60, min: 1200, max: 60 })).toEqual([
      "20:00",
      "21:00",
      "22:00",
      "23:00",
      "00:00",
      "01:00",
    ]);
    expect(list({ step: 30, after: 1410, max: 60 })).toEqual([
      "00:00",
      "00:30",
      "01:00",
    ]);
    expect(isInRange(720, 1200, 60)).toBe(false);
  });
});
