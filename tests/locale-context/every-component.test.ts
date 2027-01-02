// @depends-on-each src/**/*.svelte
// @glob-registry

// Every component with a `locale`, `timeZone` or `firstDayOfWeek` prop reads
// `setLocaleContext` when the prop is not passed.
import { cleanup, render } from "@testing-library/svelte";
import { type ComponentType, tick } from "svelte";
import { createMessages } from "../../src/Notification/messages.js";
import { createIdleTimer } from "../../src/SessionTimeout/idle-timer.js";
import { SETUPS } from "../prop-changes.data";
import { sweptComponents } from "../utils/public-components";
import LocaleContext from "./LocaleContext.test.svelte";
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

const NOT_YET = new Set([
  "AddressForm",
  "BigNumber",
  "CidrInput",
  "CountryPicker",
  "DataTable",
  "DurationInput",
  "EmptyState",
  "FilterPanel",
  "ImageViewer",
  "IntlPicker",
  "LanguagePicker",
  "Meter",
  "MultiSelect",
  "NumberInput",
  "NumberRangeInput",
  "SaveBar",
  "TableColumnFilter",
  "TokenSearch",
]);

/** Logs are read across machines, so theirs is UTC until the app says so. */
const OWN_DEFAULT = new Set(["LogViewer timeZone"]);

const NOON = Date.UTC(2026, 10, 6, 12);
const WEEKDAYS = "FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO,WE,SA";
const messages = createMessages([
  { kind: "info", title: "The invoice is ready", timestamp: NOON - 1e10 },
]);

/** What a component needs to show the value, over the props of `SETUPS`. */
const SHOWN: Record<string, Props & { component?: ComponentType }> = {
  ConditionBuilder: {
    fields: [{ id: "day", text: "Day", type: "date" }],
    value: {
      match: "all",
      items: [{ field: "day", operator: "lte", value: "2026-11-26" }],
    },
  },
  DatePicker: { component: OpenDatePicker },
  DateRangePicker: {
    value: { from: new Date(2026, 10, 2), to: new Date(2026, 10, 6) },
    open: true,
  },
  LogViewer: { component: OpenLogViewer },
  NotificationsPanel: { messages, open: true, now: NOON },
  RecurrencePicker: { value: WEEKDAYS, startDate: new Date(2026, 10, 6) },
  SavingStatus: { status: "saved", savedAt: new Date(NOON - 1e10) },
  SessionTimeoutModal: { timer: createIdleTimer({ expiresAt: NOON }) },
  TimePicker: { parse: true, value: "14:30" },
  TimeRangePicker: { value: { from: "now/w", to: "now" }, now: NOON },
  TimelineItem: { time: NOON, now: NOON + 1e10 },
  TimezonePicker: { open: true },
};

const cases = sweptComponents("tests/locale-context/every-component.test.ts")
  .filter(
    ({ name, file }) => !file.startsWith("src/viz/") && !NOT_YET.has(name),
  )
  .flatMap(({ name, source, load }) =>
    [...new Set([...source.matchAll(PROP)].map(([, prop]) => prop))]
      .filter((prop) => !OWN_DEFAULT.has(`${name} ${prop}`))
      .map((prop) => ({ name, prop, load })),
  );

describe("components read the locale context", () => {
  it.each(cases)("$name $prop", async ({ name, prop, load }) => {
    const { component = await load(), ...shown } = SHOWN[name] ?? {};
    const key = prop === "weekStart" ? "firstDayOfWeek" : prop;
    const [value, other] = VALUES[key];
    const html = async (own: Props, settings?: Props) => {
      const { [prop]: _, ...props } = { ...SETUPS[name]?.props, ...shown };
      render(LocaleContext, {
        props: { component, settings, props: { ...props, ...own } },
      });
      await tick();
      await tick();
      const result = document.body.innerHTML.replace(GENERATED_ID, "id");
      cleanup();
      return result;
    };

    const unset = await html({});
    const passed = await html({ [prop]: value });
    expect(passed, "the props don't show the value").not.toBe(unset);
    expect(await html({}, { [key]: value })).toBe(passed);
    expect(await html({ [prop]: other }, { [key]: value })).toBe(
      await html({ [prop]: other }),
    );
  });
});
