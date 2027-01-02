// @depends-on-each src/**/*.svelte
// @glob-registry

// Every component with a `locale`, `timeZone` or `firstDayOfWeek` prop reads
// `setLocaleContext` when the prop is not passed.
import { cleanup, render, waitFor } from "@testing-library/svelte";
import { type ComponentType, tick } from "svelte";
import { get, writable } from "svelte/store";
import { lazyConditionDate } from "../../src/ConditionBuilder/lazy-condition-fields.js";
import { createForm } from "../../src/Form/create-form.js";
import { createMessages } from "../../src/Notification/messages.js";
import { createIdleTimer } from "../../src/SessionTimeout/idle-timer.js";
import type { LocaleContext as Settings } from "../../src/utils/locale-context.js";
import { KEPT, SETUPS } from "../prop-changes.data";
import { sweptComponents } from "../utils/public-components";
import LocaleContext from "./LocaleContext.test.svelte";
import OpenColumnFilter from "./OpenColumnFilter.test.svelte";
import OpenDatePicker from "./OpenDatePicker.test.svelte";
import OpenLogViewer from "./OpenLogViewer.test.svelte";

type Props = Record<string, unknown>;

const PROP = /export let (locale|timeZone|firstDayOfWeek|weekStart)\b/g;
const GENERATED_ID = /ccs-[\w-]+/g;

/** A value for the context, and another one for the component. */
const VALUES: Record<string, [unknown, unknown]> = {
  locale: ["de", "fr"],
  timeZone: ["Asia/Tokyo", "America/New_York"],
  firstDayOfWeek: [3, 5],
};

/** Components that look the same with the values above. */
const OWN_VALUES: Record<string, [unknown, unknown]> = {
  "MultiSelect locale": ["sv", "de"],
};

/** Logs are read across machines, so theirs is UTC until the app says so. */
const OWN_DEFAULT = new Set(["LogViewer timeZone"]);

const NOON = Date.UTC(2026, 10, 6, 12);
const WEEKDAYS = "FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO,WE,SA";
const changed = createForm({ initialValues: { size: 0.5 } });
changed.setValue("size", 1234.5);
const messages = createMessages([
  { kind: "info", title: "The invoice is ready", timestamp: NOON - 1e10 },
]);

/** What a component needs to show the value, over the props of `SETUPS`. */
const SHOWN: Record<string, Props & { component?: ComponentType }> = {
  CidrInput: { value: "10.0.0.0/8" },
  ConditionBuilder: {
    fields: [{ id: "day", text: "Day", type: "date" }],
    value: {
      match: "all",
      items: [{ field: "day", operator: "lte", value: "2026-11-26" }],
    },
  },
  // Flags load when the menu opens, so they could come between two renders.
  CountryPicker: { open: true, flag: "none" },
  DataTable: {
    headers: [{ key: "size", value: "Size", kind: "number" }],
    rows: [{ id: "a", size: 1234.5 }],
  },
  DatePicker: { component: OpenDatePicker },
  DateRangePicker: {
    value: { from: new Date(2026, 10, 2), to: new Date(2026, 10, 6) },
    open: true,
  },
  DurationInput: { value: 5_400_000 },
  EmptyState: {
    titleText: "Nothing found",
    suggestions: [{ id: "a", text: "Leave out the zone", count: 1234 }],
  },
  FilterPanel: {
    facets: [
      {
        key: "zone",
        label: "Zone",
        type: "list",
        options: [{ value: "east", label: "East" }],
      },
    ],
    counts: { zone: { east: 1234 } },
    resultCount: 1234,
    mode: "batch",
  },
  LanguagePicker: { open: true },
  LogViewer: { component: OpenLogViewer },
  Meter: { value: 1234.5, max: 1000, overCapacity: true },
  MultiSelect: {
    items: ["z", "ö"].map((text) => ({ id: text, text })),
    open: true,
  },
  NotificationsPanel: { messages, open: true, now: NOON },
  RecurrencePicker: { value: WEEKDAYS, startDate: new Date(2026, 10, 6) },
  NumberInput: { value: 0.5 },
  NumberRangeInput: { value: [0.5, 1.5] },
  SaveBar: { form: changed, open: true },
  SavingStatus: { status: "saved", savedAt: new Date(NOON - 1e10) },
  SessionTimeoutModal: { timer: createIdleTimer({ expiresAt: NOON }) },
  TableColumnFilter: { component: OpenColumnFilter },
  TokenSearch: { value: "zone:east", resultCount: 1234 },
  TimePicker: { parse: true, value: "14:30" },
  TimeRangePicker: { value: { from: "now/w", to: "now" }, now: NOON },
  TimelineItem: { time: NOON, now: NOON + 1e10 },
  TimezonePicker: { open: true },
};

const cases = sweptComponents("tests/locale-context/every-component.test.ts")
  .filter(({ file }) => !file.startsWith("src/viz/"))
  .flatMap(({ name, source, load }) =>
    [...new Set([...source.matchAll(PROP)].map(([, prop]) => prop))]
      .filter((prop) => !OWN_DEFAULT.has(`${name} ${prop}`))
      .map((prop) => ({ name, prop, load })),
  );

async function settle() {
  await tick();
  await tick();
  await tick();
}

/**
 * The markup, without the order of attributes, and without tab stops: one
 * stays on its weekday when the week starts on another day.
 */
function contentOf(element: HTMLElement) {
  for (const child of element.querySelectorAll("*")) {
    const attributes = [...child.attributes].sort((a, b) =>
      a.name < b.name ? -1 : 1,
    );
    for (const { name, value } of attributes) {
      child.removeAttribute(name);
      if (name !== "tabindex") child.setAttribute(name, value);
    }
  }
  return element.innerHTML.replace(GENERATED_ID, "id");
}

describe("components read the locale context", () => {
  // Loaded before the first render, which the later ones are compared with.
  beforeAll(async () => {
    lazyConditionDate.load();
    await waitFor(() => expect(get(lazyConditionDate)).not.toBeNull());
  });

  it.each(cases)("$name $prop", async ({ name, prop, load }) => {
    const { component = await load(), ...shown } = SHOWN[name] ?? {};
    const key = prop === "weekStart" ? "firstDayOfWeek" : prop;
    const [value, other] = OWN_VALUES[`${name} ${prop}`] ?? VALUES[key];
    const html = async (own: Props, settings?: Props, later?: Props) => {
      const { [prop]: _, ...props } = { ...SETUPS[name]?.props, ...shown };
      const store = writable<Settings>(settings);
      render(LocaleContext, {
        props: { component, settings: store, props: { ...props, ...own } },
      });
      await settle();
      if (later) {
        store.set(later);
        await settle();
      }
      const result = contentOf(document.body);
      cleanup();
      return result;
    };

    const unset = await html({});
    const passed = await html({ [prop]: value });
    expect(passed, "the props don't show the value").not.toBe(unset);
    expect(await html({}, { [key]: value })).toBe(passed);
    if (!KEPT[name]?.[prop]) {
      expect(
        await html({}, { [key]: other }, { [key]: value }),
        "a change while the page runs",
      ).toBe(passed);
    }
    expect(await html({ [prop]: other }, { [key]: value })).toBe(
      await html({ [prop]: other }),
    );
  });
});
