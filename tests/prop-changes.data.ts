import { createForm } from "../src/Form/create-form.js";
import { readSchema } from "../src/SchemaFields/read-schema.js";
import { createIdleTimer } from "../src/SessionTimeout/idle-timer.js";
import { createUnsavedChanges } from "../src/UnsavedChanges/unsaved-changes.js";

/**
 * What a component needs to render more than an empty shell. `to` holds the
 * later value of a prop that a plain string, number or boolean can't stand for.
 */
type Setup = { props?: Record<string, unknown>; to?: Record<string, unknown> };

/** None where `hydrate-sweep.hydrate.test.ts` renders on the server. */
const BODY = globalThis.document?.body;
const HEADERS = [
  { key: "name", value: "Name" },
  { key: "size", value: "Size", kind: "number" },
];
const ROWS = [
  { id: "a", name: "Alpha", size: 1200 },
  { id: "b", name: "Beta", size: 34 },
];
const MORE_ROWS = [...ROWS, { id: "c", name: "Gamma", size: 5 }];
const ITEMS = [
  { id: "a", text: "Alpha" },
  { id: "b", text: "Beta" },
];
const DECISION = { id: "a", titleText: "Which one?", options: ITEMS };
const MORE_ITEMS = [...ITEMS, { id: "c", text: "Gamma" }];
const NODES = [
  { id: "a", text: "Alpha", nodes: [{ id: "a1", text: "Alpha one" }] },
  { id: "b", text: "Beta" },
];
const changedForm = (values: Record<string, string | boolean>) => {
  const initialValues: typeof values = { name: "Billing", weekly: true };
  const form = createForm({ id: "settings", initialValues });
  for (const [name, value] of Object.entries(values))
    form.setValue(name, value);
  return form;
};
const schemaFields = (title: string) => {
  const { fields, options } = readSchema({
    title,
    properties: { name: { type: "string", title } },
  });
  return { fields, form: createForm({ ...options, id: title }) };
};
const MORE_NODES = [...NODES, { id: "c", text: "Gamma" }];
const POINTS = [
  { day: 1, load: 10, zone: "east" },
  { day: 2, load: 1400, zone: "east" },
  { day: 1, load: 30, zone: "west" },
  { day: 2, load: 25, zone: "west" },
];
const MORE_POINTS = [...POINTS, { day: 3, load: 70, zone: "east" }];
const NODES_TREE = [
  { id: "all", parent: null },
  { id: "a", parent: "all", size: 3 },
  { id: "b", parent: "all", size: 1 },
];
const MORE_NODES_TREE = [...NODES_TREE, { id: "c", parent: "a", size: 2 }];
const TILES = [
  { id: "east", label: "East", row: 0, column: 1 },
  { id: "west", label: "West", row: 0, column: 0 },
];
const FEATURES = [0, 10].map((x) => ({
  id: x ? "east" : "west",
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [x, 0],
        [x + 10, 0],
        [x + 10, 10],
        [x, 10],
      ],
    ],
  },
}));
const SHARES = [
  { id: "a", label: "Alpha", value: 1600 },
  { id: "b", label: "Beta", value: 40 },
];
const MORE_SHARES = [...SHARES, { id: "c", label: "Gamma", value: 5 }];
const STAGES = [
  { id: "a", label: "Visits", value: 9000 },
  { id: "b", label: "Orders", value: 300 },
];
const FACETS = [
  {
    key: "zone",
    label: "Zone",
    type: "list",
    options: [
      { value: "", label: "" },
      { value: "east", label: "East" },
    ],
  },
  { key: "size", label: "Size", type: "number", edges: [0, 1000, 2000] },
];
const FILTERS = [{ key: "zone", op: "eq", values: ["east"] }];
const MORE_FILTERS = [...FILTERS, { key: "size", op: "gte", values: [1000] }];
const DAY = Date.UTC(2026, 10, 6);
const HOUR = 3_600_000;
const FILE = new File(["12345"], "report.csv", { type: "text/csv" });
const OTHER_FILE = new File(["123"], "plan.pdf", { type: "application/pdf" });
const CHART = { data: POINTS, x: "day", y: "load", series: "zone" };
const PERIODS = {
  data: POINTS,
  x: "day",
  open: "load",
  high: "load",
  low: "load",
  close: "day",
};
const SPREAD = { data: POINTS, x: "zone", y: "load" };
const SPREAD_TO = {
  data: MORE_POINTS,
  color: "teal",
  highlight: ["west"],
  selected: { series: "Median", index: 0 },
  statLabels: { median: "Middle" },
};
const CHART_TO = {
  data: MORE_POINTS,
  hidden: ["west"],
  highlight: ["west"],
  selected: "west",
  secondary: ["west"],
};

export const SETUPS: Record<string, Setup> = {
  ActivityLanes: {
    props: {
      lanes: [{ id: "a", name: "Alpha" }],
      events: [{ id: 1, lane: "a", start: DAY, end: DAY + HOUR, text: "Run" }],
      now: DAY + 2 * HOUR,
    },
    to: { lanes: [{ id: "a", name: "Beta" }] },
  },
  AppliedFilters: {
    props: { facets: FACETS, filters: FILTERS },
    to: { filters: MORE_FILTERS },
  },
  AreaChart: { props: CHART, to: CHART_TO },
  BarChart: { props: CHART, to: CHART_TO },
  BigNumber: {
    props: { labelText: "Visits", value: 12_345, total: 50_000 },
    to: { value: 7 },
  },
  Board: {
    props: {
      columns: [
        { id: "tests", title: "Tests", limit: 2 },
        { id: "live", title: "Open" },
      ],
      items: [{ id: "a", column: "tests" }],
    },
    to: {
      columns: [{ id: "tests", title: "Checks", limit: 3 }],
      items: [
        { id: "b", column: "tests" },
        { id: "a", column: "tests" },
      ],
      cardHeight: "5rem",
      headingLevel: 4,
    },
  },
  BulletChart: {
    props: { value: 40, target: 60, max: 100 },
    to: { bands: [20, 50] },
  },
  CirclePackChart: {
    props: { data: POINTS, value: "load", label: "day", group: "zone" },
    to: { data: MORE_POINTS, hidden: ["east"] },
  },
  MarimekkoChart: {
    props: { data: POINTS, x: "day", y: "load", series: "zone" },
    to: { data: MORE_POINTS, hidden: ["east"] },
  },
  FlameGraph: {
    props: { data: NODES_TREE, id: "id", parent: "parent", value: "size" },
    to: { data: MORE_NODES_TREE, root: "a", maxDepth: 1 },
  },
  IcicleChart: {
    props: { data: NODES_TREE, id: "id", parent: "parent", value: "size" },
    to: { data: MORE_NODES_TREE, root: "a", maxDepth: 1, hidden: ["a"] },
  },
  SequenceSunburst: {
    props: { data: POINTS, steps: "zone", value: "load" },
    to: { data: MORE_POINTS, trail: true, hidden: ["east"] },
  },
  SunburstChart: {
    props: { data: NODES_TREE, id: "id", parent: "parent", value: "size" },
    to: { data: MORE_NODES_TREE, root: "a", maxDepth: 1, hidden: ["a"] },
  },
  ParallelCoordinates: {
    props: { data: POINTS, dimensions: ["day", "load"], series: "zone" },
    to: {
      data: MORE_POINTS,
      dimensions: ["load", "day"],
      brushable: true,
      brushes: { load: [20, 100] },
      hidden: ["east"],
    },
  },
  RadarChart: {
    props: { data: POINTS, axis: "day", value: "load", series: "zone" },
    to: { data: MORE_POINTS, hidden: ["east"], max: 100 },
  },
  UpSetPlot: {
    props: {
      data: [{ in: ["a"] }, { in: ["a", "b"] }],
      sets: [{ id: "a" }, { id: "b" }],
      membership: "in",
    },
    to: {
      data: [{ in: ["b"] }, { in: ["a", "b"] }, { in: ["b"] }],
      sets: [{ id: "b" }, { id: "a", label: "First" }],
      top: 1,
      selected: "b",
    },
  },
  AlluvialChart: {
    props: { data: POINTS, source: "zone", target: "day", value: "load" },
    to: {
      data: MORE_POINTS,
      selected: "east",
      height: 300,
      highlight: ["west"],
    },
  },
  ChordDiagram: {
    props: { data: POINTS, source: "zone", target: "day", value: "load" },
    to: { data: MORE_POINTS, order: ["east"], diameter: 200 },
  },
  ArcDiagram: {
    props: {
      nodes: [
        { id: "a", kind: "x" },
        { id: "b", kind: "y" },
      ],
      links: [{ from: "a", to: "b", n: 2 }],
      id: "id",
      group: "kind",
      source: "from",
      target: "to",
      value: "n",
    },
    to: {
      nodes: [
        { id: "b", kind: "y" },
        { id: "a", kind: "x" },
      ],
      links: [
        { from: "a", to: "b", n: 3 },
        { from: "b", to: "a", n: 1 },
      ],
      directed: true,
      hidden: ["x"],
    },
  },
  GraphCanvas: {
    props: {
      nodes: [
        { id: "a", kind: "x", team: "one" },
        { id: "b", kind: "y", team: "two" },
      ],
      links: [{ from: "a", to: "b" }],
      id: "id",
      group: "kind",
      source: "from",
      target: "to",
    },
    to: {
      nodes: [
        { id: "b", kind: "y", team: "two" },
        { id: "a", kind: "x", team: "one" },
        { id: "c", kind: "x", team: "one" },
      ],
      links: [
        { from: "b", to: "a" },
        { from: "a", to: "c" },
      ],
      lane: "team",
      lanes: ["two", "one"],
      collapsed: ["a"],
      selected: "b",
      transform: { k: 1, tx: 10, ty: 10 },
    },
  },
  NodeEditor: {
    props: {
      nodes: [
        { id: "a", name: "A", x: 0, y: 0, left: 8, top: 8 },
        { id: "b", name: "B", x: 240, y: 0, left: 8, top: 160 },
      ],
      links: [{ from: "a", to: "b", when: "Yes", key: "ab" }],
      id: "id",
      source: "from",
      target: "to",
    },
    to: {
      nodes: [
        { id: "b", name: "B", x: 0, y: 0, left: 8, top: 160 },
        { id: "a", name: "A", x: 240, y: 0, left: 8, top: 8 },
        { id: "c", name: "C", x: 0, y: 160, left: 240, top: 8 },
      ],
      links: [
        { from: "b", to: "a", when: "No", key: "ba" },
        { from: "b", to: "c", when: "Yes", key: "bc" },
      ],
      label: "name",
      x: "left",
      y: "top",
      linkId: "key",
      linkLabel: "when",
      selected: { nodes: ["b"], links: ["b->c"] },
      transform: { k: 1, tx: 10, ty: 10 },
    },
  },
  HivePlot: {
    props: {
      nodes: [
        { id: "a", kind: "x" },
        { id: "b", kind: "y" },
      ],
      links: [{ from: "a", to: "b" }],
      id: "id",
      group: "kind",
      source: "from",
      target: "to",
    },
    to: {
      nodes: [
        { id: "b", kind: "y" },
        { id: "c", kind: "x" },
      ],
      links: [{ from: "b", to: "c" }],
      order: ["y"],
      selected: "b",
    },
  },
  WordCloudChart: {
    props: { data: POINTS, word: "day", value: "load", group: "zone" },
    to: { data: MORE_POINTS, hidden: ["east"], maxWords: 1 },
  },
  ChoroplethChart: {
    props: { data: POINTS, features: FEATURES, region: "zone", value: "load" },
    to: {
      data: MORE_POINTS,
      points: [{ label: "Port", at: [5, 5], value: 4 }],
      projection: "equirectangular",
      selected: "east",
    },
  },
  TileGridMap: {
    props: { data: POINTS, layout: TILES, region: "zone", value: "load" },
    to: { data: MORE_POINTS, layout: "europe", selected: "east" },
  },
  OrgChart: {
    props: { data: NODES_TREE, id: "id", parent: "parent", group: "parent" },
    to: { data: MORE_NODES_TREE, collapsed: ["a"], hidden: ["a"] },
  },
  TreeChart: {
    props: { data: NODES_TREE, id: "id", parent: "parent" },
    to: { data: MORE_NODES_TREE, collapsed: ["a"], type: "dendrogram" },
  },
  TreemapChart: {
    props: { data: POINTS, value: "load", label: "day", group: "zone" },
    to: {
      data: MORE_POINTS,
      root: "west",
      hidden: ["east"],
      highlight: ["west"],
    },
  },
  BumpChart: {
    props: { data: POINTS, x: "day", y: "load", series: "zone" },
    to: { data: MORE_POINTS, highlight: ["west"], selected: "west" },
  },
  CellGraphic: { props: { values: [1, 5, 2] }, to: { values: [4, 5, 9] } },
  Chart: { props: CHART, to: CHART_TO },
  ChangedField: {
    props: { changed: true, savedText: "90 days", labelText: "Keep for" },
    to: { savedText: "", labelText: "Name", readonly: true },
  },
  ChatSteps: {
    props: {
      open: true,
      steps: [{ id: "a", text: "Read", status: "complete" }],
    },
    to: { steps: [{ id: "a", text: "Write", status: "active" }] },
  },
  ChatTask: {
    props: { steps: ["Read", "Write"], status: "working" },
    to: { steps: ["Read", "Check", "Write"] },
  },
  CheckboxGroup: { to: { selected: ["a"] } },
  Citation: { props: { sources: [1, 2] }, to: { sources: [3] } },
  CodeEditor: {
    props: { value: "a = 1", problems: [{ line: 1, text: "Unknown a" }] },
    to: {
      height: "10rem",
      problems: [],
      savedValue: "a = 1",
      value: "b = 1\n",
    },
  },
  CodeFind: { props: { open: true } },
  CodeHint: { props: { items: ITEMS }, to: { items: MORE_ITEMS } },
  CodeSnippet: { props: { code: "npm install", type: "multi" } },
  ComboBox: {
    props: { items: ITEMS, open: true, value: "Al" },
    to: { items: MORE_ITEMS, selectedId: "b" },
  },
  ComboChart: {
    props: { ...CHART, bars: ["east"], lines: ["west"] },
    to: CHART_TO,
  },
  CommandPalette: {
    props: {
      open: true,
      groups: [{ id: "g", label: "Pages", items: ITEMS }],
      query: "zzz",
    },
    to: { groups: [{ id: "g", label: "Files", items: MORE_ITEMS }] },
  },
  ActivityFeed: {
    props: {
      items: [
        {
          id: "1",
          author: { id: "jw", name: "Jana Wendt" },
          date: "2026-12-29T09:31:00Z",
          text: "We have two",
        },
        {
          id: "2",
          kind: "event",
          author: { name: "Tobias Kern" },
          date: "2026-12-29T09:32:00Z",
          text: "started",
        },
      ],
      now: new Date("2026-12-29T10:42:00Z"),
      locale: "en",
      timeZone: "UTC",
    },
    to: {
      onlyComments: true,
      lastVisit: "2026-12-29T09:00:00Z",
      earlier: 3,
    },
  },
  CommentField: {
    props: { labelText: "Comment" },
    to: { value: "Order them", open: true, helperText: "Message to Jana" },
  },
  CommentThread: {
    props: {
      comments: [
        {
          id: "1",
          author: { id: "jw", name: "Jana Wendt" },
          date: "2026-12-29T09:31:00Z",
          text: "We have two",
        },
      ],
      now: new Date("2026-12-29T10:42:00Z"),
      locale: "en",
      timeZone: "UTC",
    },
    to: {
      comments: [
        {
          id: "1",
          author: { id: "jw", name: "Jana Wendt" },
          date: "2026-12-29T09:31:00Z",
          text: "We have three",
          editedAt: "2026-12-29T09:33:00Z",
        },
      ],
      userId: "jw",
    },
  },
  ConditionBuilder: {
    props: {
      fields: [{ id: "size", text: "Size", type: "number" }],
      value: {
        match: "all",
        items: [{ field: "size", operator: "gte", value: 3 }],
      },
    },
    to: { value: { match: "any", items: [] } },
  },
  DashboardGrid: {
    props: { editing: true, tiles: [{ id: "a", width: 1 }] },
    to: {
      tiles: [
        { id: "b", width: 2 },
        { id: "a", width: 4 },
      ],
    },
  },
  DataGrid: {
    props: { columns: [{ key: "name" }, { key: "size" }], rows: ROWS },
    to: { rows: MORE_ROWS, changes: { a: { name: "Renamed" } } },
  },
  DataTable: {
    props: { headers: HEADERS, rows: ROWS },
    to: {
      rows: MORE_ROWS,
      headers: HEADERS.slice(0, 1),
      sortKey: "name",
      selectedRowIds: ["a"],
      expandedRowIds: ["a"],
      nonExpandableRowIds: ["a"],
      nonSelectableRowIds: ["a"],
      highlightedRowIds: ["a"],
      columnWidths: { name: 200 },
    },
  },
  DateCalendar: {
    props: {
      value: new Date(2026, 10, 6),
      today: new Date(2026, 10, 3),
      month: new Date(2026, 10, 1),
    },
    to: {
      value: new Date(2026, 10, 9),
      dayNote: (date: Date) => (date.getDate() === 9 ? "Full" : undefined),
      noteLegendText: "Has a note",
    },
  },
  DecisionQueue: {
    props: { items: [DECISION] },
    to: { items: [{ ...DECISION, titleText: "Which day?" }], max: 1 },
  },
  DeltaIndicator: { props: { value: 0.123 }, to: { value: -0.4 } },
  DiffViewer: {
    props: { oldText: "a\nb", newText: "a\nc", fileName: "a.ts" },
    to: { highlight: (text: string) => [{ type: "comment", text }] },
  },
  MergeView: {
    props: {
      base: "a\nb",
      current: { text: "a\nB", name: "main" },
      incoming: { text: "a\n2", name: "Mei" },
    },
    to: {
      base: "a\nc",
      current: { text: "a", name: "release" },
      incoming: { text: "a\n3", name: "Tom" },
      highlight: (text: string) => [{ type: "comment", text }],
    },
  },
  DonutChart: {
    props: { data: SHARES, value: "value", category: "label" },
    to: { data: MORE_SHARES, highlight: ["Beta"] },
  },
  DotStrip: { props: { values: [1, 5, 2] }, to: { values: [4, 5, 9] } },
  Dropdown: {
    props: { items: ITEMS, open: true, selectedId: "a" },
    to: { items: MORE_ITEMS, selectedId: "b" },
  },
  DueLine: {
    props: { from: DAY, to: DAY + 9 * HOUR, now: DAY + HOUR, due: DAY + HOUR },
    to: { due: DAY + 5 * HOUR },
  },
  DueScale: {
    props: { from: DAY, to: DAY + 9 * HOUR, now: DAY + HOUR },
    to: { now: DAY + 2 * HOUR },
  },
  DivergingBarChart: {
    props: { data: POINTS, x: "day", y: "load", series: "zone" },
    to: { data: MORE_POINTS, highlight: ["2"], order: ["west", "east"] },
  },
  DumbbellChart: { props: CHART, to: CHART_TO },
  PasswordRequirements: {
    props: {
      value: "a",
      requirements: [
        { id: "number", text: "A number", test: (v: string) => v.length > 1 },
      ],
    },
    to: { value: "a1", invalid: true, labelText: "Needs" },
  },
  ErrorSummary: {
    props: { errors: [{ fieldId: "a", message: "Enter a name" }] },
    to: { errors: [{ fieldId: "b", message: "Enter a size" }] },
  },
  ListDetail: {
    props: { ids: ["a", "b", "c"], selectedId: "a", detailText: "First" },
    to: {
      ids: ["c", "b"],
      selectedId: "b",
      detailText: "Second",
      listText: "Requests",
      fill: true,
    },
  },
  ListDetailItem: {
    props: { id: "a" },
    to: { id: "b", href: "?request=b" },
  },
  AddressForm: {
    props: { value: { country: "DE", locality: "Köln" } },
    to: {
      value: { country: "US", locality: "Norfolk" },
      countries: ["IS", "US"],
      include: ["name"],
      errors: { locality: "No such city." },
      locale: "de",
    },
  },
  FieldRepeater: {
    props: { items: [{ name: "Lena" }], legendText: "People" },
    to: {
      items: [{ name: "Tomasz" }, { name: "Ines" }],
      min: 2,
      layout: "row",
      nameOf: (item: { name: string }) => item.name,
      collapsible: true,
      detailOf: (item: { name: string }) => item.name,
      errorCountOf: (item: { name: string }) => item.name.length,
      errorCountText: String,
    },
  },
  FileField: {
    props: { files: [FILE], multiple: true },
    to: { files: [FILE, OTHER_FILE] },
  },
  FileUploader: { props: { files: [FILE], status: "edit" } },
  FileUploaderRejections: {
    props: { rejected: [{ file: FILE, reason: "type" }] },
    to: { rejected: [{ file: OTHER_FILE, reason: "size" }] },
  },
  FilterPanel: {
    props: { facets: FACETS, filters: FILTERS },
    to: { filters: MORE_FILTERS },
  },
  FloatingPortal: { props: { anchor: BODY } },
  FunnelBars: {
    props: { stages: STAGES },
    to: { stages: STAGES.slice(0, 1) },
  },
  FunnelChart: {
    props: { stages: STAGES },
    to: { stages: STAGES.slice(0, 1) },
  },
  FunnelCompare: {
    props: {
      funnels: [
        { id: "a", label: "May", stages: STAGES },
        { id: "b", label: "June", stages: STAGES },
      ],
    },
    to: { selected: "b" },
  },
  HeatStrip: { props: { values: [1, 5, 2] }, to: { values: [4, 5, 9] } },
  Heatmap: {
    props: { data: POINTS, x: "day", y: "zone", value: "load" },
    to: { data: MORE_POINTS, yOrder: ["west", "east"], xOrder: [2, 1] },
  },
  Histogram: {
    props: { data: [1, 2, 2, 3, 9], value: (n: number) => n },
    to: { data: [1, 4, 4, 9], bins: 3, markers: [{ x: 2, label: "Limit" }] },
  },
  LikertMatrix: {
    props: { statements: [{ id: "a", text: "It is fast" }] },
    to: {
      statements: [{ id: "a", text: "It is slow" }],
      value: { a: 2 },
    },
  },
  LineChart: { props: CHART, to: { ...CHART_TO, dashed: ["west"] } },
  RetentionChart: { props: CHART, to: { ...CHART_TO, baseline: 0.5 } },
  LollipopChart: { props: CHART, to: CHART_TO },
  Markdown: { props: { source: "**Hi** [there](https://ibm.com)" } },
  Menu: { props: { anchor: BODY } },
  MicroDonut: { props: { data: SHARES }, to: { data: MORE_SHARES } },
  MicroFunnel: {
    props: { stages: STAGES },
    to: { stages: STAGES.slice(0, 1) },
  },
  MicroHistogram: { props: { values: [1, 2, 2, 9] }, to: { bins: 3 } },
  MultiSelect: {
    props: { items: ITEMS, open: true, selectedIds: ["a"], filterable: true },
    to: { items: MORE_ITEMS, selectedIds: ["b"] },
  },
  MonthCalendar: {
    props: {
      month: "2027-03",
      today: "2027-03-10",
      items: [{ id: "a", start: "2027-03-08", text: "Load test" }],
    },
    to: {
      month: "2027-04",
      today: "2027-04-02",
      items: [{ id: "b", start: "2027-04-08T09:00", text: "Fire drill" }],
      openDay: "2027-04-08",
      selectedId: "b",
      firstDayOfWeek: 1,
      headingLevel: 3,
    },
  },
  NumberInput: { props: { value: 5 }, to: { value: 6 } },
  NumberRangeInput: {
    props: { min: 0, max: 100, value: [200, 20] },
    to: { value: [1, 2] },
  },
  PaginationNav: { props: { total: 12 }, to: { total: 3 } },
  ParetoChart: {
    props: { data: POINTS, x: "day", y: "load" },
    to: { ...CHART_TO, hidden: ["Cumulative"], highlight: ["2"] },
  },
  PeoplePicker: {
    props: {
      open: true,
      items: [
        { id: "a", name: "Ada" },
        { id: "g", name: "Ops", memberCount: 4 },
      ],
      value: [{ id: "a", name: "Ada" }],
    },
    to: { value: [] },
  },
  PinCodeInput: {
    to: { value: "1234", code: ["1", "2", "3", "4"], groups: [2, 2] },
  },
  ProgressBar: { props: { value: 20 }, to: { value: 40 } },
  RankBars: {
    props: { data: SHARES },
    to: { data: MORE_SHARES, highlight: ["b"] },
  },
  RecursiveList: { props: { nodes: NODES }, to: { nodes: MORE_NODES } },
  RelativeTime: {
    props: { date: DAY, now: DAY + HOUR },
    to: { now: DAY + 5 * HOUR },
  },
  RunStrip: {
    props: {
      domain: [DAY, DAY + 24 * HOUR],
      runs: [{ start: DAY, end: DAY + HOUR }],
    },
    to: {
      runs: [{ start: DAY + HOUR }],
      waits: [{ start: DAY + 2 * HOUR }],
      now: DAY + 3 * HOUR,
    },
  },
  ScatterChart: {
    props: { data: POINTS, x: "day", y: "load", series: "zone" },
    to: CHART_TO,
  },
  SessionTimeoutModal: {
    props: { timer: createIdleTimer({ timeout: 1_800_000 }) },
    to: {
      timer: createIdleTimer({ expiresAt: 0 }),
      announceAt: [20],
      description: ({ time }: { time: string }) => `Ends in ${time}`,
      endedDescription: ({ time }: { time: string }) => `Ended at ${time}`,
      announcement: (seconds: number) => `${seconds} seconds`,
    },
  },
  SaveBar: {
    props: {
      form: changedForm({ name: "Billing Europe" }),
      labels: { name: "Name" },
      open: true,
    },
    to: {
      form: changedForm({ name: "Billing Asia", weekly: false }),
      labels: { name: "Workspace" },
      formatValue: String,
      countText: String,
      failedText: String,
      undoDescription: (label: string) => `${label}: Undo`,
    },
  },
  SchemaFields: {
    props: schemaFields("Billing"),
    to: {
      ...schemaFields("Address"),
      optionalText: (label: string) => `${label} (if any)`,
    },
  },
  Scheduler: {
    props: {
      rows: ITEMS,
      spans: [{ from: 480, to: 1020 }],
      items: [{ id: 1, row: "a", from: 540, to: 600, text: "Visit" }],
    },
    to: { rows: MORE_ITEMS, items: [] },
  },
  SearchMatches: { props: { count: 3, position: 1 }, to: { count: 0 } },
  // Its `open` says whether the menu shows, and follows the focus.
  SearchMenu: { props: { open: false } },
  ShellBanner: {
    props: { items: [{ id: "a", kind: "info", title: "Upgrade tonight" }] },
    to: { items: [{ id: "b", kind: "error", title: "Down" }] },
  },
  Slider: { props: { value: 10 }, to: { marks: [{ value: 20, label: "x" }] } },
  RangeSlider: {
    props: { value: 10, valueUpper: 60 },
    to: { marks: [{ value: 20, label: "x" }] },
  },
  SlopeChart: {
    props: { data: POINTS, x: "day", y: "load", series: "zone" },
    to: {
      data: MORE_POINTS,
      highlight: ["west"],
      periods: [2, 1],
      selected: "west",
    },
  },
  Sparkline: { props: { values: [1, 5, 2] }, to: { values: [4, 5, 9] } },
  StackedBar: {
    props: { data: SHARES },
    to: { data: MORE_SHARES, highlight: ["b"] },
  },
  StarRating: { props: { value: 2 }, to: { value: 4 } },
  StepGrid: {
    props: {
      steps: ITEMS,
      groups: ITEMS,
      items: [{ id: 1, group: "a", shares: [1, 0.5] }],
    },
    to: { items: [{ id: 1, group: "b", shares: [0, 0.5] }] },
  },
  StepLine: {
    props: {
      steps: [{ state: "complete", text: "Read" }, { state: "current" }],
    },
    to: { steps: [{ state: "error", text: "Read" }] },
  },
  Stepper: {
    props: { steps: ["Read", "Write"] },
    to: { steps: ["Read", "Check", "Write"] },
  },
  SurveyScale: { to: { labels: ["No", "Maybe", "Yes"] } },
  TextAnnotations: {
    props: {
      annotations: [
        {
          id: "days",
          range: { start: 0, end: 18 },
          quote: "within thirty days",
        },
      ],
    },
    to: { activeId: "days", open: true, headingLevel: 4 },
  },
  TagInput: { props: { value: ["a", "b"] }, to: { value: ["c"] } },
  ThresholdSlider: {
    props: {
      bins: [
        { x0: 0, x1: 5, count: 3 },
        { x0: 5, x1: 10, count: 8 },
      ],
    },
    to: { marks: [{ x: 3, text: "Typical" }], ticks: [0, 5, 10] },
  },
  TileGrid: { props: { items: ITEMS }, to: { items: MORE_ITEMS } },
  TimeRangePicker: {
    props: { value: { from: "now-2h", to: "now" }, now: DAY, open: true },
    to: {
      value: { from: "now-1d", to: "now" },
      now: DAY + 9 * HOUR,
      min: "2026-01-01",
      max: "2026-12-31",
    },
  },
  TimeSlotPicker: {
    props: {
      today: new Date(2026, 11, 2),
      timeZone: "UTC",
      slots: [3, 10, 17].map((day) => new Date(Date.UTC(2026, 11, day, 9))),
    },
    to: {
      today: new Date(2026, 11, 4),
      timeZone: "Asia/Tokyo",
      timeZones: ["Asia/Tokyo"],
      slots: [new Date(Date.UTC(2026, 11, 11, 16))],
      value: new Date(Date.UTC(2026, 11, 11, 16)),
      duration: 30,
      minDate: new Date(2026, 11, 5),
      maxDate: new Date(2026, 11, 24),
      firstDayOfWeek: 1,
      hourCycle: "h23",
      headingLevel: 3,
    },
  },
  Timeline: {
    props: {
      now: DAY,
      items: [{ id: "a", time: DAY - HOUR, titleText: "Up" }],
    },
    to: {
      items: [{ id: "b", time: DAY - HOUR, titleText: "Down" }],
      size: "xs",
    },
  },
  TokenSearch: {
    props: { open: false, facets: FACETS, filters: FILTERS },
    to: { filters: MORE_FILTERS },
  },
  ToolbarColumnSettings: { props: { headers: HEADERS } },
  ToolbarColumnVisibility: { props: { headers: HEADERS } },
  TreeSelect: {
    props: { nodes: NODES, open: true, selectedId: "b" },
    to: { nodes: MORE_NODES, selectedId: "a1", expandedIds: ["a"] },
  },
  ChangeCount: {
    props: { added: 3, removed: 2 },
    to: { added: 1204, removed: 318, alignColumns: true },
  },
  FileTree: {
    props: { paths: ["a/b.js", "c.js"], expandedIds: ["a"] },
    to: {
      paths: ["a/b.js", "a/d.js", "c.js"],
      expandedIds: [],
      selectedIds: ["c.js"],
      changes: { "c.js": "added" },
      problems: { "c.js": 2 },
    },
  },
  TreeView: {
    props: { nodes: NODES, expandedIds: ["a"] },
    to: { nodes: MORE_NODES, expandedIds: [], selectedIds: ["b"] },
  },
  TreeViewGrid: {
    props: { nodes: NODES, headers: [{ key: "text", value: "Name" }] },
    to: { nodes: MORE_NODES, expandedIds: ["a"], selectedIds: ["b"] },
  },
  UnsavedChangesPrompt: { props: { store: createUnsavedChanges() } },
  UploadList: {
    props: {
      tasks: [
        { id: 1, file: FILE, status: "uploading", progress: 0.4 },
        { id: 2, file: OTHER_FILE, status: "waiting" },
      ],
    },
    to: { tasks: [{ id: 1, file: FILE, status: "error" }] },
  },
  UptimeBar: {
    props: { data: [{ status: "up" }, { status: "down", label: "May 2" }] },
    to: { data: [{ status: "up" }] },
  },
  LogViewer: {
    props: { items: [{ text: "Alpha", level: "info", time: 0 }] },
    to: {
      height: "10rem",
      items: [{ text: "Beta", level: "warn" }],
      searchText: "bet",
      minLevel: "warn",
    },
  },
  VirtualList: {
    props: { items: ITEMS, itemHeight: 40, height: 200 },
    to: { items: MORE_ITEMS },
  },
  WaffleChart: {
    props: { data: SHARES },
    to: { data: MORE_SHARES, highlight: ["b"] },
  },
  WinLoss: { props: { data: [1, -1, 0] }, to: { data: [1, 1] } },
  BeeswarmChart: { props: SPREAD, to: SPREAD_TO },
  BoxplotChart: { props: SPREAD, to: SPREAD_TO },
  CandlestickChart: {
    props: PERIODS,
    to: {
      data: MORE_POINTS,
      highlight: ["2"],
      selected: "2",
      priceLabels: { open: "First" },
    },
  },
  StockChart: {
    props: PERIODS,
    to: {
      data: MORE_POINTS,
      volume: "load",
      mode: "line",
      overlays: [{ type: "sma", period: 2 }],
      indicators: [{ type: "rsi", period: 1 }],
      priceLabels: { open: "First" },
    },
  },
  ForestPlot: {
    props: { data: POINTS, label: "zone", estimate: "load", lo: 1, hi: 90 },
    to: {
      data: MORE_POINTS,
      highlight: ["west"],
      selected: "west",
      overall: { estimate: 4, lo: 2, hi: 6 },
      nullValue: 0,
      weight: "load",
    },
  },
  RidgelineChart: {
    props: { data: POINTS, x: "load", series: "zone" },
    to: {
      data: MORE_POINTS,
      highlight: ["west"],
      selected: "west",
      bandwidth: 4,
    },
  },
  CalendarHeatmap: {
    props: { data: POINTS, date: () => "2026-03-02", value: "load" },
    to: { data: MORE_POINTS, selectable: true, selected: "2026-03-02" },
  },
  HorizonChart: {
    props: { data: POINTS, x: "load", y: "load", series: "zone" },
    to: { data: MORE_POINTS, highlight: ["west"], selected: 2 },
  },
  EventTimeline: {
    props: { data: POINTS, at: () => 0, kind: "zone", row: "day" },
    to: {
      data: MORE_POINTS,
      at: "load",
      kinds: { west: "success" },
      selectable: true,
      selected: "1/0",
    },
  },
  GanttChart: {
    props: { data: POINTS, start: () => "2026-12-01", end: () => "2026-12-04" },
    to: {
      data: MORE_POINTS,
      id: (_: unknown, i: number) => i,
      group: "zone",
      progress: () => 0.5,
      dependsOn: () => 0,
      today: "2026-12-08",
      columns: [{ key: "zone", header: "Zone" }],
      highlight: ["west"],
      closed: [{ from: "2026-12-02", to: "2026-12-02", label: "Holiday" }],
      selectable: true,
      selected: 1,
    },
  },
  StatusGrid: {
    props: { data: POINTS, id: (_: unknown, i: number) => i, state: "zone" },
    to: {
      data: MORE_POINTS,
      group: "day",
      selectable: true,
      selected: 1,
      states: { west: "success" },
    },
  },
  StateTimeline: {
    props: {
      data: POINTS,
      row: "zone",
      state: "day",
      start: () => 0,
      end: "load",
    },
    to: {
      data: MORE_POINTS,
      highlight: ["west"],
      columns: [{ key: "load", header: "Load" }],
      rowData: { west: { load: 4 }, east: { load: 2 } },
      closed: [{ from: "2026-12-02", to: "2026-12-02", label: "Holiday" }],
      selectable: true,
      selected: "west/0",
      states: { 1: "success" },
    },
  },
  ViolinPlot: { props: SPREAD, to: { ...SPREAD_TO, bandwidth: 4 } },
  WaterfallChart: {
    props: { data: POINTS, x: "day", y: "load" },
    to: { ...CHART_TO, highlight: ["2"], totals: ["2"] },
  },
};

const KEEPS_DRAFT = "an open panel keeps what is being edited";
const ON_OPEN = "an open menu keeps the option it highlights";
const DETECTED_ON_MOUNT = "documented to run once, on mount";

/** Props whose later value isn't followed, on purpose, with why. */
export const KEPT: Record<string, Record<string, string>> = {
  ComboBox: {
    selectedId: ON_OPEN,
    typeahead: "completes a text that is typed, not one it starts with",
  },
  Countdown: { seconds: "the length to start from; `remaining` changes it" },
  CountryPicker: { detect: DETECTED_ON_MOUNT },
  DataTable: { loading: "a table that has shown rows keeps them" },
  Dropdown: { selectedId: ON_OPEN, mixed: ON_OPEN },
  HeaderNav: { links: "documented as read once, on mount" },
  ImageLoader: { lazy: "an image that has loaded isn't loaded again" },
  LanguagePicker: { detect: DETECTED_ON_MOUNT },
  MultiSelect: { selectedIds: "the options are put in order as it opens" },
  PinCodeInput: { value: "documented as derived from `code`" },
  Search: Object.fromEntries(
    ["helperText", "invalidText", "warnText"].map((name) => [
      name,
      "a frame added later would mount the input again and lose its focus",
    ]),
  ),
  TimeRangePicker: { value: KEEPS_DRAFT, timeZone: KEEPS_DRAFT },
  TimeSlotPicker: { loading: "the day that was on show keeps its heading" },
  TimezonePicker: { detect: DETECTED_ON_MOUNT },
  FileTree: { expandedIds: "a folder that was open stays in the page, hidden" },
  TreeView: { expandedIds: "a branch that was open stays in the page, hidden" },
  TreeSelect: { selectedId: ON_OPEN, selectionMode: ON_OPEN },
};
