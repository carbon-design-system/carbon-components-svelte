// @vitest-environment node
import type {
  ConditionField,
  ConditionGroup,
} from "carbon-components-svelte/ConditionBuilder/condition-model";
import {
  createItemKeys,
  dateFormatOf,
  nextField,
  removeAt,
  timesOf,
  timeText,
  valueForOperator,
  valueText,
} from "carbon-components-svelte/ConditionBuilder/condition-model";

const amount = {
  id: "amount",
  text: "Amount",
  type: "number",
  unit: "€",
} as const satisfies ConditionField;

const rule = {
  match: "all",
  items: [
    { field: "amount", operator: "gte", value: 3000 },
    {
      match: "any",
      items: [{ field: "device", operator: "in", value: ["New"] }],
    },
    { field: "known", operator: "lte", value: 2 },
  ],
} as const satisfies ConditionGroup;

describe("condition model", () => {
  it.each([
    ["en-US", "€", "€3,000.5"],
    ["de-DE", "€", "3.000,5 €"],
    ["en-US", "days", "3,000.5 days"],
  ])("writes a number with its unit for %s: %s", (locale, unit, text) => {
    expect(
      valueText(
        { ...amount, unit },
        { field: "amount", operator: "gte", value: 3000.5 },
        locale,
        (id) => id,
      ),
    ).toBe(text);
  });

  it("removes a group with its last condition", () => {
    expect(removeAt(rule, [1, 0]).items).toEqual([
      rule.items[0],
      rule.items[2],
    ]);
  });

  it("keeps the keys of the other items when one is removed", () => {
    const keys = createItemKeys();
    const before = keys.sync(rule).items?.map(({ key }) => key);
    keys.remove([0]);
    const copy = JSON.parse(JSON.stringify(removeAt(rule, [0])));
    expect(keys.sync(copy).items?.map(({ key }) => key)).toEqual(
      before?.slice(1),
    );
  });

  it("keeps the value when a comparison takes several or one", () => {
    const one = { field: "bank", operator: "eq", value: "Poland" } as const;
    expect(valueForOperator(one, "in")).toEqual(["Poland"]);
    expect(
      valueForOperator(
        { ...one, operator: "in", value: ["Poland", "Italy"] },
        "eq",
      ),
    ).toBe("Poland");
    expect(valueForOperator({ ...one, value: "" }, "in")).toEqual([]);
  });

  it("starts with a field that the group doesn't use yet", () => {
    const known = { ...amount, id: "known", unit: "days" };
    const bank = { ...amount, id: "bank" };
    expect(nextField([amount, known, bank], rule)).toBe(bank);
    expect(nextField([amount, known], rule)).toBe(amount);
  });

  it.each([
    ["en-US", "6:00 AM"],
    ["en-GB", "06:00"],
    ["fi-FI", "06.00"],
  ])("writes an early hour for %s", (locale, text) => {
    expect(timeText("06:00", locale).replace(/\s/g, " ")).toBe(text);
  });

  it.each([
    ["en-US", "m/d/Y"],
    ["de-DE", "d.m.Y"],
    ["sv-SE", "Y-m-d"],
    ["ar-EG", "d/m/Y"],
    ["th-TH", "d/m/Y"],
  ])("writes a date in the order of %s", (locale, format) => {
    expect(dateFormatOf(locale)).toBe(format);
  });

  it("lists a time that isn't on a step", () => {
    const times = timesOf(60, "22:15");
    expect(times.slice(-4)).toEqual(["22:00", "22:15", "23:00", "24:00"]);
  });
});
