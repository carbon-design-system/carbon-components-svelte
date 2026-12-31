/** What `component-laws.svelte5.test.ts` found in a component, by law. */
type Known = Record<string, Record<string, string[]>>;

const upAndDownOn = (element: string) => [
  `ArrowUp on ${element}`,
  `ArrowDown on ${element}`,
];
const arrowsOn = (element: string) => [
  `ArrowLeft on ${element}`,
  `ArrowRight on ${element}`,
  ...upAndDownOn(element),
];

/**
 * The laws a component breaks today. The sweep holds each one to exactly
 * this list, so a fix takes its entry out and nothing new gets in.
 */
export const KNOWN: Known = {
  // Each reports what it found or was given, and a listener may rely on it.
  "fires no event on mount": {
    CommandPalette: ["open"],
    FileUploader: ["add"],
    LocalStorage: ["save"],
    SessionStorage: ["save"],
    TimeSlotPicker: ["view"],
  },
  "leaves arrow keys with a modifier to the browser": {
    ActivityLanes: arrowsOn("button.bx--viz-lanes__bar"),
    AreaChart: arrowsOn("input.bx--viz-chart__slider"),
    BarChart: arrowsOn("input.bx--viz-chart__slider"),
    Chart: arrowsOn("input.bx--viz-chart__slider"),
    ComboBox: upAndDownOn("input.bx--text-input"),
    ComboChart: arrowsOn("input.bx--viz-chart__slider"),
    CommandPalette: upAndDownOn("input.bx--command-palette__field"),
    ConditionBuilder: [
      ...upAndDownOn("button.bx--list-box__field"),
      ...upAndDownOn("input"),
    ],
    CountryPicker: upAndDownOn("input.bx--text-input"),
    DataGrid: arrowsOn("div.bx--data-grid__cell"),
    DateCalendar: arrowsOn("span.bx--date-picker__day"),
    Dropdown: upAndDownOn("button.bx--list-box__field"),
    DumbbellChart: arrowsOn("input.bx--viz-chart__slider"),
    BeeswarmChart: arrowsOn("input.bx--viz-chart__slider"),
    BoxplotChart: arrowsOn("input.bx--viz-chart__slider"),
    ViolinPlot: arrowsOn("input.bx--viz-chart__slider"),
    FilterPanel: upAndDownOn("input"),
    HeaderSwitcher: upAndDownOn("button.bx--header__action"),
    LanguagePicker: upAndDownOn("input.bx--text-input"),
    LineChart: arrowsOn("input.bx--viz-chart__slider"),
    LollipopChart: arrowsOn("input.bx--viz-chart__slider"),
    MultiSelect: upAndDownOn("input.bx--text-input"),
    ParetoChart: arrowsOn("input.bx--viz-chart__slider"),
    PeoplePicker: [
      "ArrowRight on button.bx--tag__close-icon",
      "ArrowLeft on input.bx--tag-input__input",
      ...upAndDownOn("input.bx--tag-input__input"),
    ],
    PinCodeInput: [
      "ArrowRight on input.bx--text-input",
      "ArrowLeft on input.bx--text-input",
    ],
    ProfileMenu: upAndDownOn("button.bx--header__action"),
    ScatterChart: arrowsOn("input.bx--viz-chart__slider"),
    SearchMenu: ["ArrowDown on input.bx--search-input"],
    TagInput: ["ArrowLeft on input.bx--tag-input__input"],
    ThemeDropdown: upAndDownOn("button.bx--list-box__field"),
    TimeRangePicker: ["ArrowDown on button.bx--time-range-picker__range"],
    TimeSlotPicker: arrowsOn("span.bx--date-picker__day"),
    TimezonePicker: upAndDownOn("input.bx--text-input"),
    TokenSearch: ["ArrowDown on input.bx--search-input"],
    TreeSelect: arrowsOn("button.bx--list-box__field"),
    FileTree: arrowsOn("li.bx--tree-node"),
    TreeView: arrowsOn("li.bx--tree-node"),
    TreeViewGrid: arrowsOn("tr"),
    WaterfallChart: arrowsOn("input.bx--viz-chart__slider"),
    BumpChart: arrowsOn("input.bx--viz-chart__slider"),
    TreemapChart: arrowsOn("input.bx--viz-chart__slider"),
    MarimekkoChart: arrowsOn("input.bx--viz-chart__slider"),
    SequenceSunburst: arrowsOn("input.bx--viz-chart__slider"),
    SunburstChart: arrowsOn("input.bx--viz-chart__slider"),
    ParallelCoordinates: arrowsOn("input.bx--viz-chart__slider"),
    RadarChart: arrowsOn("input.bx--viz-chart__slider"),
    AlluvialChart: arrowsOn("input.bx--viz-chart__slider"),
    ChordDiagram: arrowsOn("input.bx--viz-chart__slider"),
    ArcDiagram: arrowsOn("input.bx--viz-chart__slider"),
    GraphCanvas: arrowsOn("input.bx--viz-chart__slider"),
    HivePlot: arrowsOn("input.bx--viz-chart__slider"),
    WordCloudChart: arrowsOn("input.bx--viz-chart__slider"),
    ChoroplethChart: arrowsOn("input.bx--viz-chart__slider"),
    TileGridMap: arrowsOn("input.bx--viz-chart__slider"),
    OrgChart: arrowsOn("input.bx--viz-chart__slider"),
    TreeChart: arrowsOn("input.bx--viz-chart__slider"),
    CirclePackChart: arrowsOn("input.bx--viz-chart__slider"),
    IcicleChart: arrowsOn("input.bx--viz-chart__slider"),
    FlameGraph: arrowsOn("input.bx--viz-chart__slider"),
    SlopeChart: arrowsOn("input.bx--viz-chart__slider"),
    ForestPlot: arrowsOn("input.bx--viz-chart__slider"),
    RidgelineChart: arrowsOn("input.bx--viz-chart__slider"),
    HorizonChart: arrowsOn("input.bx--viz-chart__slider"),
    RetentionChart: arrowsOn("input.bx--viz-chart__slider"),
    CandlestickChart: arrowsOn("input.bx--viz-chart__slider"),
    StockChart: arrowsOn("input.bx--viz-chart__slider"),
  },
  // A tree row, a day and a list box turn on and off for as long as it is held.
  "acts once while Enter or Space is held down": {
    ClickableTile: ["Enter on a.bx--tile"],
    ConditionBuilder: ["Enter on button.bx--list-box__field"],
    DateCalendar: [
      "Enter on span.bx--date-picker__day",
      "Space on span.bx--date-picker__day",
    ],
    DecisionQueue: ["Enter on input.bx--tile-input"],
    Dropdown: ["Enter on button.bx--list-box__field"],
    HeaderNavMenu: [
      "Enter on a.bx--header__menu-item",
      "Space on a.bx--header__menu-item",
    ],
    RadioTile: ["Enter on input.bx--tile-input"],
    Splitter: ["Enter on div.bx--splitter__separator"],
    ThemeDropdown: ["Enter on button.bx--list-box__field"],
    TreeSelect: [
      "Enter on button.bx--list-box__field",
      "Space on button.bx--list-box__field",
    ],
    FileTree: ["Enter on li.bx--tree-node", "Space on li.bx--tree-node"],
    TreeView: ["Enter on li.bx--tree-node", "Space on li.bx--tree-node"],
    TreeViewGrid: [
      "Enter on tr.bx--data-table--selected",
      "Space on tr.bx--data-table--selected",
    ],
  },
  "keeps a key it uses from scrolling the page": {
    TagInput: ["ArrowRight on button.bx--tag__close-icon"],
    TimeRangePicker: ["ArrowDown on button.bx--time-range-picker__range"],
  },
  "uses up an Escape or passes it on": {
    AppliedFilters: ["Escape on button.bx--tag__close-icon"],
    CommandPalette: [
      "Escape on input.bx--command-palette__field",
      "Escape on button.bx--btn",
    ],
    HeaderNavMenu: ["Escape on a.bx--header__menu-item"],
    InlineEdit: [
      "Escape on input.bx--edit-in-place__text-input",
      "Escape on button.bx--btn",
    ],
    TimeRangePicker: [
      "Escape on button.bx--time-range-picker__part",
      "Escape on button.bx--time-range-picker__range",
      "Escape on input.bx--text-input",
    ],
  },
  // The tag's tooltip still opens, which is meant. In the other two a value
  // can be picked in a panel that is `open` as the field is disabled.
  "does nothing while disabled": {
    PeoplePicker: ["click on button.bx--tooltip--a11y"],
    TagInput: ["click on button.bx--tooltip--a11y"],
    TimeRangePicker: [
      "click on button.bx--time-range-picker__range",
      "ArrowDown on button.bx--time-range-picker__range",
    ],
    // Other months can still be looked at.
    TimeSlotPicker: [
      "click on button.bx--date-picker__nav-button",
      "ArrowDown on div.bx--date-picker__month-days",
      "ArrowDown on div.bx--date-picker__week",
      "ArrowDown on span.bx--date-picker__day",
    ],
    TreeSelect: ["click on div.bx--list-box__menu-item"],
  },
  // These open to show what is chosen.
  "edits and opens nothing while read-only": {
    MultiSelect: [
      "closed: click on input.bx--text-input",
      "closed: Space on input.bx--text-input",
      "closed: ArrowDown on input.bx--text-input",
    ],
    // Selects, which isn't an edit.
    NodeEditor: [
      "Enter on div.bx--viz-canvas__node",
      "Enter on div.bx--visually-hidden",
    ],
    // The list opens to be read.
    TextAnnotations: ["closed: click on button.bx--text-annotations__toggle"],
    TreeSelect: [
      "closed: click on button.bx--list-box__field",
      "closed: Enter on button.bx--list-box__field",
      "closed: Space on button.bx--list-box__field",
      "closed: ArrowDown on button.bx--list-box__field",
    ],
  },
  "offers nothing in a skeleton": {
    ToggleSkeleton: ["input.bx--toggle", "label.bx--toggle-input__label"],
  },
  // Rows and a chart mark, not form fields: their `disabled` is their own.
  "looks disabled in a disabled fieldset": {
    FileDownloadItem: [
      "bx--file-download-item.bx--file-download-item--disabled.bx--file__selected-file.bx--file__selected-file--disabled null",
    ],
    FileUploaderItem: [
      "bx--file__selected-file.bx--file__selected-file--disabled null",
    ],
    ThresholdSlider: ["bx--viz-limit.bx--viz-limit--disabled null"],
  },
};
