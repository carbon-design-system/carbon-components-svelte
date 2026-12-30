interface ComponentCategory {
  label: string;
  components: string[];
}

export const COMPONENT_CATEGORIES: ComponentCategory[] = [
  {
    label: "Navigation",
    components: [
      "UIShell",
      "ShellBanner",
      "SubHeader",
      "BottomNav",
      "Breadcrumb",
      "Link",
      "PageHeader",
      "TableOfContents",
    ],
  },
  {
    label: "Data & lists",
    components: [
      "DataTable",
      "SelectionBar",
      "DataGrid",
      "TreeView",
      "TreeViewGrid",
      "StructuredList",
      "ContainedList",
      "OrderedList",
      "RecursiveList",
      "UnorderedList",
      "DescriptionList",
      "VirtualList",
    ],
  },
  {
    label: "Layout",
    components: [
      "Grid",
      "CssGrid",
      "Stack",
      "Box",
      "Layer",
      "ThemeZone",
      "AspectRatio",
      "Masonry",
      "ScrollGradient",
      "Accordion",
      "Disclosure",
      "Bleed",
      "Divider",
      "Carousel",
      "Splitter",
      "LayoutDirection",
    ],
  },
  {
    label: "Actions",
    components: [
      "ActionBar",
      "ActionSet",
      "Button",
      "ButtonSet",
      "ToggleButtonGroup",
      "Toolbar",
      "CopyButton",
      "CopyText",
      "OverflowMenu",
      "ContextMenu",
      "MenuButton",
      "ComboButton",
    ],
  },
  {
    label: "View controls",
    components: ["Tabs", "ContentSwitcher", "Pagination", "PaginationNav"],
  },
  {
    label: "Dropdowns",
    components: ["Dropdown", "ComboBox", "MultiSelect", "TreeSelect", "Select"],
  },
  {
    label: "Search",
    components: [
      "Search",
      "SearchMenu",
      "CommandPalette",
      "TokenSearch",
      "FilterPanel",
      "ConditionBuilder",
    ],
  },
  {
    label: "Content",
    components: [
      "Heading",
      "Text",
      "Prose",
      "Markdown",
      "Kbd",
      "LinkifiedText",
      "ItemLabel",
      "ValueChange",
      "TextChange",
      "ProposedChange",
      "Figure",
      "Flag",
      "ShortcutProvider",
      "Tag",
      "TagSet",
      "Swatch",
      "AILabel",
      "CodeSnippet",
      "RelativeTime",
      "DueLine",
      "ChatLog",
      "ChatVersions",
      "ChatApproval",
      "ChatSession",
      "ChatSteps",
      "ChatTask",
      "Citation",
      "ChatButton",
      "Countdown",
      "QRCode",
      "Timeline",
      "Scheduler",
    ],
  },
  {
    label: "Forms",
    components: [
      "CidrInput",
      "CopyInput",
      "DatePicker",
      "DurationInput",
      "DateRangePicker",
      "FileField",
      "FileUploader",
      "UploadList",
      "InlineEdit",
      "Mentions",
      "NumberInput",
      "NumberRangeInput",
      "PasswordInput",
      "PeoplePicker",
      "PinCodeInput",
      "PromptInput",
      "RecurrencePicker",
      "Slider",
      "TagInput",
      "TextArea",
      "TextInput",
      "InputGroup",
      "TimePicker",
      "TimeRangePicker",
      "TimezonePicker",
      "LanguagePicker",
      "CountryPicker",
      "Checkbox",
      "RadioButton",
      "StarRating",
      "SurveyScale",
      "LikertMatrix",
      "Toggle",
      "Form",
      "FluidForm",
      "UnsavedChanges",
      "ErrorSummary",
      "Stepper",
    ],
  },
  {
    label: "Overlays",
    components: [
      "Dialog",
      "Modal",
      "ConfirmModal",
      "ComposedModal",
      "InterstitialScreen",
      "SidePanel",
      "Popconfirm",
      "Tearsheet",
      "Popover",
      "HoverCard",
      "Toggletip",
      "Coachmark",
      "Tooltip",
      "TooltipDefinition",
      "TooltipGroup",
      "TooltipIcon",
    ],
  },
  {
    label: "Notifications",
    components: [
      "Callout",
      "InlineNotification",
      "ToastNotification",
      "NotificationQueue",
      "NotificationsPanel",
      "BadgeIndicator",
    ],
  },
  {
    label: "Status",
    components: [
      "IconIndicator",
      "ShapeIndicator",
      "EmptyState",
      "FullPageError",
      "ErrorBoundary",
    ],
  },
  {
    label: "Data visualization",
    components: [
      "ActivityLanes",
      "AreaChart",
      "BarChart",
      "BigNumber",
      "BreakdownTree",
      "BulletChart",
      "CellGraphic",
      "Chart",
      "ColumnProfile",
      "ComboChart",
      "ComparisonBar",
      "DeltaIndicator",
      "DonutChart",
      "DotStrip",
      "DumbbellChart",
      "FunnelBars",
      "FunnelChart",
      "FunnelCompare",
      "HeatCell",
      "HeatStrip",
      "Heatmap",
      "Histogram",
      "KpiCard",
      "LineChart",
      "LiveSparkline",
      "LollipopChart",
      "MessageSequence",
      "Meter",
      "MicroDonut",
      "MicroFunnel",
      "MicroHistogram",
      "ParetoChart",
      "RadialProgress",
      "RangeIndicator",
      "RankBars",
      "RunPlan",
      "ScatterChart",
      "SegmentedProgress",
      "ShareOfTotal",
      "SmallMultiples",
      "SpanWaterfall",
      "Sparkline",
      "StackedBar",
      "StageCompare",
      "TargetIndicator",
      "TimelineBar",
      "UnitChart",
      "ThresholdSlider",
      "UptimeBar",
      "VarianceIndicator",
      "WaffleChart",
      "WaterfallChart",
      "WinLoss",
    ],
  },
  {
    label: "Loading",
    components: [
      "Loading",
      "InlineLoading",
      "SavingStatus",
      "ProgressBar",
      "ProgressIndicator",
      "StepGrid",
      "StepLine",
      "SkeletonText",
      "SkeletonIcon",
      "SkeletonPlaceholder",
    ],
  },
  {
    label: "Tiles",
    components: [
      "Card",
      "Tile",
      "ClickableTile",
      "ExpandableTile",
      "SelectableTile",
      "RadioTile",
      "TileGrid",
    ],
  },
  {
    label: "Utilities",
    components: [
      "Theme",
      "Breakpoint",
      "Portal",
      "FloatingPortal",
      "LocalStorage",
      "SessionStorage",
      "History",
      "Outbox",
      "ImageCompare",
      "ImageLoader",
      "ImageViewer",
      "LazyMount",
      "Truncate",
      "Announcer",
    ],
  },
  {
    label: "Misc",
    components: [
      "UserAvatar",
      "UserAvatarGroup",
      "AgentAvatar",
      "PresenceMark",
      "Menu",
    ],
  },
];

export const CATEGORY_BY_COMPONENT: Record<string, string> =
  COMPONENT_CATEGORIES.reduce<Record<string, string>>((acc, category) => {
    for (const name of category.components) acc[name] = category.label;
    return acc;
  }, {});

export function assertCategoriesCover(componentNames: string[]): void {
  const known = new Set(componentNames);
  const categorized = new Set<string>();
  const duplicates: string[] = [];

  for (const category of COMPONENT_CATEGORIES) {
    for (const name of category.components) {
      if (categorized.has(name)) duplicates.push(name);
      categorized.add(name);
    }
  }

  const uncategorized = componentNames.filter((name) => !categorized.has(name));
  const unknown = [...categorized].filter((name) => !known.has(name));

  if (uncategorized.length || unknown.length || duplicates.length) {
    const lines = ["[component-categories] sidebar grouping is out of sync:"];
    if (uncategorized.length)
      lines.push(`  • uncategorized pages: ${uncategorized.join(", ")}`);
    if (unknown.length)
      lines.push(`  • categorized but no page exists: ${unknown.join(", ")}`);
    if (duplicates.length)
      lines.push(`  • in multiple categories: ${duplicates.join(", ")}`);
    console.warn(lines.join("\n"));
  }
}
