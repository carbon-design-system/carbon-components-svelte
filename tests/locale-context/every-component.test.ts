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
import CountedFilters from "./CountedFilters.test.svelte";
import LocaleContext from "./LocaleContext.test.svelte";
import OpenColumnFilter from "./OpenColumnFilter.test.svelte";
import OpenDatePicker from "./OpenDatePicker.test.svelte";
import OpenLogViewer from "./OpenLogViewer.test.svelte";

type Props = Record<string, unknown>;

const PROP = /export let (locale|timeZone|firstDayOfWeek|weekStart)\b/g;
const TAG = /<[^>]*>/g;
const BARE_COUNT = /\b1,?204\b/;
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
const PRICES = [
  { day: 1, load: 1234.5, low: 1200.5, high: 1300.5, zone: "east" },
  { day: 2, load: 1250.5, low: 1210.5, high: 1310.5, zone: "west" },
];
const changed = createForm({ initialValues: { size: 0.5 } });
changed.setValue("size", 1234.5);
const messages = createMessages([
  { kind: "info", title: "The invoice is ready", timestamp: NOON - 1e10 },
]);

/** What a component needs to show the value, over the props of `SETUPS`. */
const SHOWN: Record<string, Props & { component?: ComponentType }> = {
  ArcDiagram: { view: "table" },
  BreakdownTree: {
    rows: [
      { zone: "east", load: 1234.5 },
      { zone: "west", load: 1 },
    ],
    value: "load",
    dimensions: [{ key: "zone", label: "Zone" }],
  },
  BulletChart: { value: 1234.5, label: "Load" },
  BumpChart: { view: "table" },
  CandlestickChart: { data: PRICES },
  CellGraphic: { value: 1234.5 },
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
  DateTimePicker: { value: "2026-12-12T23:00" },
  DotStrip: { values: [1234.5, 2], label: "Load" },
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
  ForestPlot: { data: PRICES, lo: "low", hi: "high" },
  HeatStrip: { values: [1234.5, 2], label: "Load" },
  Histogram: { x: (n: number) => n * 1000.5 },
  HivePlot: {
    view: "table",
    links: [{ from: "a", to: "b", n: 2 }],
    value: "n",
  },
  KpiCard: { label: "Load", value: 1234.5 },
  LanguagePicker: { open: true },
  LogViewer: { component: OpenLogViewer },
  MessageSequence: {
    participants: ["a", "b"].map((id) => ({ id, label: id })),
    messages: [
      { id: 1, from: "a", to: "b", label: "Ask", at: NOON, bytes: 1234.5 },
    ],
    columns: [{ key: "bytes", header: "Bytes", format: {} }],
  },
  Meter: { value: 1234.5, max: 1000, overCapacity: true },
  MicroDonut: { label: "Load" },
  MicroFunnel: { label: "Load" },
  MicroHistogram: { values: [1234.5, 2], label: "Load" },
  MultiSelect: {
    items: ["z", "ö"].map((text) => ({ id: text, text })),
    open: true,
  },
  NotificationsPanel: { messages, open: true, now: NOON },
  NumberInput: { value: 0.5 },
  NumberRangeInput: { value: [0.5, 1.5] },
  RangeIndicator: { min: 0.5, max: 1234.5, value: 2, label: "Load" },
  RecurrencePicker: { value: WEEKDAYS, startDate: new Date(2026, 10, 6) },
  RidgelineChart: { data: PRICES },
  RunStrip: { label: "Copy" },
  SaveBar: { form: changed, open: true },
  SavingStatus: { status: "saved", savedAt: new Date(NOON - 1e10) },
  SegmentedProgress: { value: 2.5, max: 4, label: "Setup", showValue: true },
  SessionTimeoutModal: { timer: createIdleTimer({ expiresAt: NOON }) },
  SpanWaterfall: {
    data: [{ id: "a", name: "Checkout", at: 0, ms: 1500 }],
    id: "id",
    start: "at",
    duration: "ms",
    label: "name",
  },
  StackedBar: { label: "Load" },
  StageCompare: {
    data: [1234.5, 2].map((value, id) => ({
      id,
      label: `Build ${id}`,
      stages: [{ id: "lint", label: "Lint", value }],
    })),
  },
  StatusGrid: { data: Array.from({ length: 1001 }, () => ({ zone: "east" })) },
  StockChart: { data: PRICES },
  TableColumnFilter: { component: OpenColumnFilter },
  TargetIndicator: {
    value: 1234.5,
    target: 2000,
    label: "Load",
    showValue: true,
  },
  TimelineItem: { time: NOON, now: NOON + 1e10 },
  TimePicker: { parse: true, value: "14:30" },
  TimeRangePicker: { value: { from: "now/w", to: "now" }, now: NOON },
  TimezonePicker: { open: true },
  TokenSearch: { value: "zone:east", resultCount: 1234 },
  UnitChart: { value: 1234, label: "Load" },
  UptimeBar: { label: "API", fractionDigits: 2 },
  VarianceIndicator: { value: 1234.5, max: 2000, label: "Load" },
};

const MANY = Array.from({ length: 1204 }, (_, i) => `a${i}`);

/** Props with a count of 1,204, also beside a `locale` prop. */
const COUNTED: Record<string, Props & { component?: ComponentType }> = {
  ChangeCount: { added: 1204, removed: 2318 },
  DataGridSummary: { totalRows: 1204 },
  DataTable: {
    headers: [{ key: "zone", value: "Zone" }],
    rows: MANY.map((id) => ({ id, zone: "east" })),
    groupBy: "zone",
    collapsedGroups: ["east"],
  },
  DecisionQueue: {
    items: MANY.map((id) => ({ id, titleText: id, options: [] })),
  },
  FileTree: {
    paths: ["a/b.js"],
    problems: { "a/b.js": 1204 },
  },
  ListDetail: {
    ids: MANY,
    selectedId: "a1100",
  },
  // One name stays in the field.
  MultiSelect: {
    items: [...MANY, "b"].map((id) => ({ id, text: id })),
    selectedIds: [...MANY, "b"],
    selectionDisplay: "names",
  },
  PeoplePicker: {
    value: [...MANY, "b"].map((id) => ({ id, name: id })),
    maxVisible: 1,
  },
  Pagination: { totalItems: 120_400 },
  SelectionBar: { count: 1204 },
  StepGrid: {
    groups: [{ id: "east", text: "East" }],
    items: MANY.map((id) => ({ id, group: "east", shares: [1] })),
    steps: [{ id: "build", text: "Build" }],
  },
  TableFilters: { component: CountedFilters },
  TextAnnotations: {
    annotations: MANY.map((id) => ({
      id,
      range: { start: 0, end: 1 },
      quote: id,
    })),
  },
  ToolbarBatchActions: { totalSelected: 1204 },
  TreeSelect: {
    nodes: [
      { id: "a", text: "Alpha", nodes: MANY.map((id) => ({ id, text: id })) },
    ],
    selectionMode: "checkbox",
    checkedIds: MANY,
    open: true,
  },
  TreeView: {
    nodes: [
      {
        id: "a",
        text: "Alpha",
        nodes: MANY.map((id) => ({ id, text: id, status: "failed" })),
      },
    ],
  },
};

const swept = sweptComponents("tests/locale-context/every-component.test.ts");
const counted = swept.filter(({ name }) => Object.hasOwn(COUNTED, name));
const cases = swept.flatMap(({ name, file, source, load }) =>
  [...new Set([...source.matchAll(PROP)].map(([, prop]) => prop))]
    .filter((prop) => !OWN_DEFAULT.has(`${name} ${prop}`))
    .map((prop) => ({
      name,
      prop,
      load,
      // A chart of small numbers looks the same in every locale without it.
      format:
        file.startsWith("src/viz/") && /export let format\b/.test(source)
          ? { minimumFractionDigits: 1 }
          : undefined,
    })),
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

async function html(
  component: ComponentType,
  props: Props,
  settings?: Props,
  later?: Props,
) {
  const store = writable<Settings>(settings);
  render(LocaleContext, { props: { component, settings: store, props } });
  await settle();
  if (later) {
    store.set(later);
    await settle();
  }
  const result = contentOf(document.body);
  cleanup();
  return result;
}

describe("components read the locale context", () => {
  // Loaded before the first render, which the later ones are compared with.
  beforeAll(async () => {
    lazyConditionDate.load();
    await waitFor(() => expect(get(lazyConditionDate)).not.toBeNull());
  });

  it.each(cases)("$name $prop", async ({ name, prop, load, format }) => {
    const { component = await load(), ...shown } = SHOWN[name] ?? {};
    const key = prop === "weekStart" ? "firstDayOfWeek" : prop;
    const [value, other] = OWN_VALUES[`${name} ${prop}`] ?? VALUES[key];
    const show = (own: Props, settings?: Props, later?: Props) => {
      const all: Props = {
        ...(format && { format }),
        ...SETUPS[name]?.props,
        ...shown,
      };
      const { [prop]: _, ...props } = all;
      return html(component, { ...props, ...own }, settings, later);
    };

    const unset = await show({});
    const passed = await show({ [prop]: value });
    expect(passed, "the props don't show the value").not.toBe(unset);
    expect(await show({}, { [key]: value })).toBe(passed);
    if (!KEPT[name]?.[prop]) {
      expect(
        await show({}, { [key]: other }, { [key]: value }),
        "a change while the page runs",
      ).toBe(passed);
    }
    expect(await show({ [prop]: other }, { [key]: value })).toBe(
      await show({ [prop]: other }),
    );
  });

  it.each(counted)(
    "$name writes its counts in the locale",
    async ({ name, load }) => {
      const { component, ...props } = COUNTED[name];
      const loaded = component ?? (await load());
      const passed = await html(loaded, props, { locale: "de" });
      expect(passed).toMatch(/\d\.\d{3}/);
      expect(passed.replace(TAG, " ")).not.toMatch(BARE_COUNT);
      expect(
        await html(loaded, props, { locale: "fr" }, { locale: "de" }),
        "a change while the page runs",
      ).toBe(passed);
    },
  );

  it("have no count in the language of the browser", () => {
    const own = swept.filter(({ source }) =>
      source.includes(".toLocaleString()"),
    );
    expect(own.map(({ name }) => name)).toEqual([]);
  });
});
