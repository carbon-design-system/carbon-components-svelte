import { screen } from "@testing-library/svelte";
import ActivityFeed from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
import Board from "carbon-components-svelte/Board/Board.svelte";
import Citation from "carbon-components-svelte/Citation/Citation.svelte";
import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
import CommentThread from "carbon-components-svelte/CommentThread/CommentThread.svelte";
import ConditionBuilder from "carbon-components-svelte/ConditionBuilder/ConditionBuilder.svelte";
import DashboardGrid from "carbon-components-svelte/DashboardGrid/DashboardGrid.svelte";
import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
import DecisionQueue from "carbon-components-svelte/DecisionQueue/DecisionQueue.svelte";
import ErrorSummary from "carbon-components-svelte/ErrorSummary/ErrorSummary.svelte";
import FileUploader from "carbon-components-svelte/FileUploader/FileUploader.svelte";
import AppliedFilters from "carbon-components-svelte/FilterPanel/AppliedFilters.svelte";
import FilterPanel from "carbon-components-svelte/FilterPanel/FilterPanel.svelte";
import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
import MonthCalendar from "carbon-components-svelte/MonthCalendar/MonthCalendar.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";
import TextAnnotations from "carbon-components-svelte/TextAnnotations/TextAnnotations.svelte";
import TileGrid from "carbon-components-svelte/TileGrid/TileGrid.svelte";
import TimeSlotPicker from "carbon-components-svelte/TimeSlotPicker/TimeSlotPicker.svelte";
import Timeline from "carbon-components-svelte/Timeline/Timeline.svelte";
import TokenSearch from "carbon-components-svelte/TokenSearch/TokenSearch.svelte";
import TreeSelect from "carbon-components-svelte/TreeSelect/TreeSelect.svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import TreeViewGrid from "carbon-components-svelte/TreeViewGrid/TreeViewGrid.svelte";
import ShellBanner from "carbon-components-svelte/UIShell/ShellBanner.svelte";
import { Chart } from "carbon-components-svelte/viz";
import DatePicker from "../DatePicker/DatePicker.test.svelte";
import DatePickerProps from "../DatePicker/DatePickerProps.test.svelte";
import DatePickerSelectedDates from "../DatePicker/DatePickerSelectedDates.test.svelte";
import { getDayByNumber, openCalendar } from "../DatePicker/helpers";
import DiffViewerDetails from "../DiffViewer/DiffViewerDetails.test.svelte";
import { openMenu, optionTexts } from "../MultiSelect/helpers";
import SelectableTileGroup from "../Tile/SelectableTileGroup.test.svelte";
import CheckboxGroupField from "../form-field-contract/fixtures/CheckboxGroupField.test.svelte";
import { user } from "../utils/user";
import type { CollectionCase, Exemptions } from "./contract";
import ContextMenuGroupHost from "./fixtures/ContextMenuGroupHost.test.svelte";

const MOVE_BUTTON = /^Move /;
const CHANGE_BUTTON = /^Change /;

const NAME_HEADER = /Name/;
const PORT_HEADER = /Port/;
const SOURCE_BUTTON = /^Source/;

const statusFacets = (values: string[]) => [
  {
    key: "status",
    label: "Status",
    type: "list",
    options: values.map((value) => ({ value })),
  },
];

const bodyRowTexts = () =>
  screen
    .getAllByRole("row")
    .filter((row) => row.closest("tbody"))
    // Svelte 3 keeps the space between the cells.
    .map((row) => row.textContent?.replaceAll(/\s+/g, ""));

const DISABLED_DAY = "bx--date-picker__day--disabled";

const checkbox = (name: string) => screen.getByRole("checkbox", { name });

// An expanded node's accessible name includes its children's text.
const treeItem = (text: string) => {
  const item = screen.getByText(text).closest('[role="treeitem"]');
  assert(item);
  return item;
};

const twoRows = [
  { id: "a", name: "Alpha", port: 2 },
  { id: "b", name: "Bravo", port: 1 },
];

const nameHeader = [{ key: "name", value: "Name" }];

const rowCheckbox = (id: string) => {
  const input = document.querySelector(`tr[data-row="${id}"] input`);
  assert(input instanceof HTMLInputElement);
  return input;
};

const expandButton = (id: string) => {
  const button = document.querySelector(
    `button[aria-controls$="expandable-row-${id}"]`,
  );
  assert(button instanceof HTMLButtonElement);
  return button;
};

const treeNodes = () => [
  { id: "a", text: "Alpha", nodes: [{ id: "a1", text: "Alpha 1" }] },
  { id: "b", text: "Bravo", nodes: [{ id: "b1", text: "Bravo 1" }] },
];

const comment = (id: string, text: string) => ({
  id,
  text,
  author: { id: "tk", name: "Tobias Kern" },
  date: "2026-12-29T09:12:00Z",
});

export const cases: CollectionCase[] = [
  {
    name: "TextAnnotations",
    component: TextAnnotations,
    prop: "annotations",
    initial: () => [{ id: "a", range: { start: 0, end: 5 }, quote: "Alpha" }],
    replacement: () => [
      { id: "b", range: { start: 0, end: 5 }, quote: "Bravo" },
      { id: "c", range: { start: 9, end: 16 }, quote: "Charlie" },
    ],
    check: () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.getByText("Bravo")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    },
  },
  {
    name: "ActivityFeed",
    component: ActivityFeed,
    prop: "items",
    initial: () => [comment("a", "Alpha")],
    replacement: () => [
      comment("b", "Bravo"),
      { ...comment("c", "Charlie"), kind: "event" },
    ],
    check: () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.getByText("Bravo")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    },
  },
  {
    name: "Board",
    component: Board,
    prop: "items",
    props: { columns: [{ id: "tests", title: "Tests" }] },
    initial: () => [{ id: "a", column: "tests" }],
    replacement: () => [
      { id: "b", column: "tests" },
      { id: "c", column: "tests" },
    ],
    check: () => {
      expect(
        screen
          .getAllByRole("button", { name: MOVE_BUTTON })
          .map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Move b", "Move c"]);
    },
  },
  {
    name: "Board",
    component: Board,
    prop: "columns",
    props: {},
    initial: () => [{ id: "tests", title: "Tests" }],
    replacement: () => [
      { id: "tests", title: "Checks" },
      { id: "live", title: "Open" },
    ],
    check: () => {
      expect(
        screen
          .getAllByRole("heading")
          .map((title) => title.textContent?.trim()),
      ).toEqual(["Checks", "Open"]);
    },
  },
  {
    name: "MonthCalendar",
    component: MonthCalendar,
    prop: "items",
    props: { month: "2027-03", today: "2027-03-10" },
    initial: () => [{ id: "a", start: "2027-03-08", text: "Load test" }],
    replacement: () => [
      { id: "b", start: "2027-03-09", text: "Fire drill" },
      { id: "c", start: "2027-03-09T09:00", text: "Audit" },
    ],
    check: () => {
      expect(
        screen.getByRole("button", { name: "Tuesday, March 9, 2 entries" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Monday, March 8" }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "DashboardGrid",
    component: DashboardGrid,
    prop: "tiles",
    props: { editing: true },
    initial: () => [{ id: "a", width: 1 }],
    replacement: () => [
      { id: "b", width: 2 },
      { id: "c", width: 1 },
    ],
    check: () => {
      expect(
        screen
          .getAllByRole("button", { name: CHANGE_BUTTON })
          .map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Change b", "Change c"]);
    },
  },
  {
    name: "TimeSlotPicker",
    component: TimeSlotPicker,
    prop: "slots",
    props: { timeZone: "UTC", locale: "en-GB", today: new Date(2026, 11, 2) },
    initial: () => [new Date("2026-12-03T09:00:00Z")],
    replacement: () => [
      new Date("2026-12-03T10:00:00Z"),
      new Date("2026-12-03T11:00:00Z"),
    ],
    check: () => {
      expect(
        screen.getAllByRole("radio").map((radio) => radio.textContent?.trim()),
      ).toEqual(["10:00", "11:00"]);
    },
  },
  {
    name: "CodeEditor",
    component: CodeEditor,
    prop: "problems",
    props: { value: "a\nb" },
    initial: () => [{ line: 1, text: "Alpha" }],
    replacement: () => [{ line: 2, text: "Charlie" }],
    check: () => {
      expect(screen.getAllByText("Charlie")).not.toHaveLength(0);
      expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
    },
  },
  {
    name: "DiffViewer",
    component: DiffViewerDetails,
    prop: "details",
    props: { oldText: "a\nb", newText: "a\nc" },
    initial: () => [{ id: "first", side: "new", number: 1 }],
    replacement: () => [{ id: "second", side: "new", number: 2 }],
    check: () => {
      expect(
        screen.getByRole("textbox", { name: "Reply to second" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: "Reply to first" }),
      ).not.toBeInTheDocument();
    },
  },
  {
    name: "LogViewer",
    component: LogViewer,
    prop: "items",
    initial: () => [{ text: "Alpha" }, { text: "Bravo" }],
    replacement: () => [{ text: "Charlie" }, { text: "Bravo" }],
    check: () => {
      expect(screen.getByText("Charlie")).toBeInTheDocument();
      expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
    },
  },
  {
    name: "CheckboxGroup",
    component: CheckboxGroupField,
    prop: "selected",
    initial: () => ["a"],
    replacement: () => ["b"],
    check: async () => {
      expect(checkbox("B")).toBeChecked();
      expect(checkbox("A")).not.toBeChecked();
      await user.click(checkbox("A"));
      expect(checkbox("B")).toBeChecked();
    },
  },
  {
    name: "SelectableTileGroup",
    component: SelectableTileGroup,
    prop: "selected",
    initial: () => ["option1"],
    replacement: () => ["option2"],
    check: async () => {
      expect(checkbox("Option 2")).toBeChecked();
      expect(checkbox("Option 1")).not.toBeChecked();
      await user.click(checkbox("Option 1"));
      expect(checkbox("Option 2")).toBeChecked();
    },
  },
  {
    name: "Chart",
    // `x` and `y` are required, which the contract's component type is not.
    component: Chart as unknown as CollectionCase["component"],
    prop: "data",
    props: { x: "month", y: "sales", title: "Sales", view: "table" },
    initial: () => [{ month: "Jan", sales: 4 }],
    replacement: () => [
      { month: "Feb", sales: 7 },
      { month: "Mar", sales: 9 },
    ],
    check: () => {
      expect(bodyRowTexts()).toEqual(["Feb7", "Mar9"]);
    },
  },
  {
    name: "ContextMenuGroup",
    component: ContextMenuGroupHost,
    prop: "selectedIds",
    initial: () => ["option1"],
    replacement: () => ["option2"],
    check: () => {
      const option = (name: string) =>
        screen.getByRole("menuitemcheckbox", { name });
      expect(option("Option 2")).toHaveAttribute("aria-checked", "true");
      expect(option("Option 1")).toHaveAttribute("aria-checked", "false");
    },
  },
  {
    name: "ErrorSummary",
    component: ErrorSummary,
    prop: "errors",
    initial: () => [{ fieldId: "name", message: "Enter a name" }],
    replacement: () => [{ fieldId: "plan", message: "Choose a plan" }],
    check: () => {
      expect(
        screen.getByRole("link", { name: "Choose a plan" }),
      ).toHaveAttribute("href", "#plan");
      expect(screen.queryByText("Enter a name")).not.toBeInTheDocument();
    },
  },
  {
    name: "DatePicker",
    component: DatePicker,
    prop: "disabledDates",
    props: { datePickerType: "single", value: "03/01/2024" },
    initial: () => ["03/15/2024"],
    replacement: () => ["03/16/2024"],
    check: async () => {
      const calendar = await openCalendar();
      expect(getDayByNumber(calendar, 16)).toHaveClass(DISABLED_DAY);
      expect(getDayByNumber(calendar, 15)).not.toHaveClass(DISABLED_DAY);
    },
  },
  {
    name: "DatePicker",
    component: DatePicker,
    prop: "enabledDates",
    // flatpickr shows today's month unless the anchor `value` is enabled.
    props: { datePickerType: "single", value: "03/15/2024" },
    initial: () => ["03/15/2024"],
    replacement: () => ["03/15/2024", "03/16/2024"],
    check: async () => {
      const calendar = await openCalendar();
      expect(getDayByNumber(calendar, 16)).not.toHaveClass(DISABLED_DAY);
      expect(getDayByNumber(calendar, 17)).toHaveClass(DISABLED_DAY);
    },
  },
  {
    name: "DatePicker",
    component: DatePickerProps,
    prop: "presets",
    initial: () => [{ label: "Release", value: new Date(2024, 2, 15) }],
    replacement: () => [{ label: "Freeze", value: new Date(2024, 2, 16) }],
    check: async () => {
      await openCalendar();
      expect(screen.getByRole("button", { name: "Freeze" })).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "Release" }),
      ).not.toBeInTheDocument();
    },
  },
  {
    name: "DatePicker",
    component: DatePickerSelectedDates,
    prop: "selectedDates",
    initial: () => [new Date(2024, 2, 1)],
    replacement: () => [new Date(2024, 2, 5)],
    check: () => {
      expect(screen.getByLabelText("Date")).toHaveValue("03/05/2024");
    },
  },
  {
    name: "DataTable",
    component: DataTable,
    prop: "rows",
    props: { sortable: true, headers: [{ key: "name", value: "Name" }] },
    initial: () => [
      { id: "a", name: "Alpha" },
      { id: "b", name: "Bravo" },
    ],
    replacement: () => [
      { id: "d", name: "Delta" },
      { id: "c", name: "Charlie" },
    ],
    check: async () => {
      expect(bodyRowTexts()).toEqual(["Delta", "Charlie"]);
      await user.click(screen.getByRole("button", { name: NAME_HEADER }));
      expect(bodyRowTexts()).toEqual(["Charlie", "Delta"]);
    },
  },
  {
    name: "DataTable",
    component: DataTable,
    prop: "headers",
    props: { sortable: true, rows: twoRows },
    initial: () => [{ key: "name", value: "Name" }],
    replacement: () => [{ key: "port", value: "Port" }],
    check: async () => {
      expect(bodyRowTexts()).toEqual(["2", "1"]);
      await user.click(screen.getByRole("button", { name: PORT_HEADER }));
      expect(bodyRowTexts()).toEqual(["1", "2"]);
    },
  },
  {
    name: "DataTable",
    component: DataTable,
    prop: "sortBy",
    props: { sortable: true, headers: nameHeader, rows: twoRows },
    initial: () => [{ key: "name", direction: "ascending" }],
    replacement: () => [{ key: "name", direction: "descending" }],
    check: () => {
      expect(screen.getByRole("columnheader")).toHaveAttribute(
        "aria-sort",
        "descending",
      );
    },
  },
  {
    name: "DataTable",
    component: DataTable,
    prop: "selectedRowIds",
    props: { selectable: true, headers: nameHeader, rows: twoRows },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: async () => {
      expect(rowCheckbox("b")).toBeChecked();
      expect(rowCheckbox("a")).not.toBeChecked();
      await user.click(rowCheckbox("a"));
      expect(rowCheckbox("b")).toBeChecked();
    },
  },
  {
    name: "DataTable",
    component: DataTable,
    prop: "expandedRowIds",
    props: { expandable: true, headers: nameHeader, rows: twoRows },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: async () => {
      expect(expandButton("b")).toHaveAttribute("aria-expanded", "true");
      expect(expandButton("a")).toHaveAttribute("aria-expanded", "false");
      await user.click(expandButton("a"));
      expect(expandButton("b")).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    name: "FileUploader",
    component: FileUploader,
    prop: "files",
    props: { status: "edit" },
    initial: () => [new File(["a"], "alpha.txt")],
    replacement: () => [new File(["b"], "bravo.txt")],
    check: () => {
      expect(screen.getByText("bravo.txt")).toBeInTheDocument();
      expect(screen.queryByText("alpha.txt")).not.toBeInTheDocument();
    },
  },
  {
    name: "AppliedFilters",
    component: AppliedFilters,
    prop: "filters",
    props: { facets: statusFacets(["held", "settled"]) },
    initial: () => [{ key: "status", op: "eq", values: ["held"] }],
    replacement: () => [{ key: "status", op: "eq", values: ["settled"] }],
    check: () => {
      expect(screen.getByRole("group")).toHaveTextContent("settled");
      expect(screen.getByRole("group")).not.toHaveTextContent("held");
    },
  },
  {
    name: "AppliedFilters",
    component: AppliedFilters,
    prop: "facets",
    props: { filters: [{ key: "status", op: "eq", values: ["held"] }] },
    initial: () => [{ key: "status", label: "Status", type: "list" }],
    replacement: () => [{ key: "status", label: "State", type: "list" }],
    check: () => {
      expect(screen.getByRole("group")).toHaveTextContent("State");
    },
  },
  {
    name: "FilterPanel",
    component: FilterPanel,
    prop: "filters",
    props: { facets: statusFacets(["held", "settled"]) },
    initial: () => [{ key: "status", op: "eq", values: ["held"] }],
    replacement: () => [{ key: "status", op: "eq", values: ["settled"] }],
    check: () => {
      expect(screen.getByRole("checkbox", { name: "settled" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "held" })).not.toBeChecked();
    },
  },
  {
    name: "FilterPanel",
    component: FilterPanel,
    prop: "facets",
    initial: () => statusFacets(["held"]),
    replacement: () => statusFacets(["settled"]),
    check: async () => {
      const option = screen.getByRole("checkbox", { name: "settled" });
      await user.click(option);
      expect(option).toBeChecked();
    },
  },
  {
    name: "ConditionBuilder",
    component: ConditionBuilder,
    prop: "fields",
    props: {
      value: {
        match: "all",
        items: [{ field: "amount", operator: "gte", value: 3000 }],
      },
    },
    initial: () => [{ id: "amount", text: "Amount", type: "number" }],
    replacement: () => [{ id: "amount", text: "Total", type: "number" }],
    check: () => {
      expect(
        screen.getByRole("group", { name: "Total at least 3,000" }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "TokenSearch",
    component: TokenSearch,
    prop: "filters",
    props: { facets: statusFacets(["held", "settled"]) },
    initial: () => [{ key: "status", op: "eq", values: ["held"] }],
    replacement: () => [{ key: "status", op: "eq", values: ["settled"] }],
    check: () => {
      expect(screen.getByRole("combobox")).toHaveValue("status:settled");
    },
  },
  {
    name: "TokenSearch",
    component: TokenSearch,
    prop: "facets",
    props: { value: "status:settled" },
    initial: () => statusFacets(["held"]),
    replacement: () => statusFacets(["settled"]),
    check: () => {
      expect(screen.getByRole("combobox")).not.toBeInvalid();
    },
  },
  {
    name: "MultiSelect",
    component: MultiSelect,
    prop: "selectedIds",
    props: {
      labelText: "Contact",
      items: [
        { id: "a", text: "Alpha" },
        { id: "b", text: "Bravo" },
      ],
    },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: async () => {
      await openMenu();
      expect(screen.getByRole("option", { name: "Bravo" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getByRole("option", { name: "Alpha" })).toHaveAttribute(
        "aria-selected",
        "false",
      );
    },
  },
  {
    name: "MultiSelect",
    component: MultiSelect,
    prop: "items",
    props: { labelText: "Contact" },
    initial: () => [
      { id: "b", text: "Bravo" },
      { id: "c", text: "Charlie" },
    ],
    replacement: () => [
      { id: "d", text: "Delta" },
      { id: "a", text: "Alpha" },
    ],
    check: async () => {
      await openMenu();
      expect(optionTexts()).toEqual(["Alpha", "Delta"]);
    },
  },
  {
    name: "TreeView",
    component: TreeView,
    prop: "nodes",
    props: { labelText: "Tree" },
    initial: () => [
      { id: "a", text: "Alpha" },
      { id: "b", text: "Bravo" },
    ],
    replacement: () => [{ id: "c", text: "Charlie" }],
    check: async (instance) => {
      (instance as TreeView).showNode("c");
      expect(
        await screen.findByRole("treeitem", { name: "Charlie" }),
      ).toHaveAttribute("aria-selected", "true");
    },
  },
  {
    name: "TreeView",
    component: TreeView,
    prop: "selectedIds",
    props: { labelText: "Tree", nodes: treeNodes() },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: () => {
      expect(treeItem("Bravo")).toHaveAttribute("aria-selected", "true");
      expect(treeItem("Alpha")).toHaveAttribute("aria-selected", "false");
    },
  },
  {
    name: "TreeView",
    component: TreeView,
    prop: "expandedIds",
    props: { labelText: "Tree", nodes: treeNodes() },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: () => {
      expect(treeItem("Bravo")).toHaveAttribute("aria-expanded", "true");
      expect(treeItem("Alpha")).toHaveAttribute("aria-expanded", "false");
    },
  },
  {
    name: "TreeView",
    component: TreeView,
    prop: "checkedIds",
    props: {
      labelText: "Tree",
      selectionMode: "checkbox",
      // "deep" rewrites the ids on mount, and in Svelte 5 a prop the
      // component wrote keeps its own value over the parent's later edits.
      checkMode: "node",
      nodes: [
        { id: "a", text: "Alpha" },
        { id: "b", text: "Bravo" },
      ],
    },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: () => {
      expect(treeItem("Bravo")).toHaveAttribute("aria-checked", "true");
      expect(treeItem("Alpha")).toHaveAttribute("aria-checked", "false");
    },
  },
  {
    name: "TreeViewGrid",
    component: TreeViewGrid,
    prop: "nodes",
    props: { labelText: "Tree" },
    initial: () => [{ id: "a", text: "Alpha" }],
    replacement: () => [{ id: "c", text: "Charlie" }],
    check: async (instance) => {
      (instance as TreeViewGrid).showNode("c");
      expect(
        await screen.findByRole("row", { name: "Charlie", selected: true }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "TreeViewGrid",
    component: TreeViewGrid,
    prop: "selectedIds",
    props: { labelText: "Tree", nodes: treeNodes() },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: () => {
      expect(
        screen.getByRole("row", { name: "Bravo", selected: true }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "TreeViewGrid",
    component: TreeViewGrid,
    prop: "expandedIds",
    props: { labelText: "Tree", nodes: treeNodes() },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: () => {
      expect(
        screen.getByRole("row", { name: "Bravo", expanded: true }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "PromptInput",
    component: PromptInput,
    prop: "attachments",
    initial: () => [{ id: "a", name: "q3-report.pdf" }],
    replacement: () => [{ id: "b", name: "budget.xlsx" }],
    check: async () => {
      expect(screen.queryByText("q3-report.pdf")).toBeNull();
      await user.click(
        screen.getByRole("button", { name: "Remove budget.xlsx" }),
      );
      expect(screen.queryByText("budget.xlsx")).toBeNull();
    },
  },
  {
    name: "PromptInput",
    component: PromptInput,
    prop: "history",
    initial: () => ["Summarize the incident"],
    replacement: () => ["Draft the release note"],
    check: async () => {
      const field = screen.getByRole("textbox", { name: "Message" });
      field.focus();
      await user.keyboard("{ArrowUp}");
      expect(field).toHaveValue("Draft the release note");
    },
  },
  {
    name: "CommentThread",
    component: CommentThread,
    prop: "comments",
    initial: () => [comment("a", "Alpha")],
    replacement: () => [comment("b", "Bravo"), comment("c", "Charlie")],
    check: () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.getByText("Bravo")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    },
  },
  {
    name: "DecisionQueue",
    component: DecisionQueue,
    prop: "items",
    initial: () => [{ id: "a", titleText: "Alpha", options: [] }],
    replacement: () => [
      { id: "b", titleText: "Bravo", options: [{ id: "x", text: "This" }] },
      { id: "c", titleText: "Charlie", options: [] },
    ],
    check: async () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      await user.click(screen.getByRole("radio", { name: "This" }));
      expect(screen.getByRole("button", { name: "Use" })).toBeEnabled();
      await user.click(screen.getByRole("button", { name: "Charlie" }));
      expect(
        screen.getByRole("radiogroup", { name: "Charlie" }),
      ).toBeInTheDocument();
    },
  },
  {
    name: "TileGrid",
    component: TileGrid,
    prop: "items",
    props: { labelText: "Services" },
    initial: () => [
      { id: "a", text: "Alpha" },
      { id: "b", text: "Bravo" },
    ],
    replacement: () => [
      { id: "c", text: "Charlie" },
      { id: "d", text: "Delta" },
    ],
    check: async () => {
      expect(screen.queryByRole("button", { name: "Alpha" })).toBeNull();
      await user.click(screen.getByRole("button", { name: "Charlie" }));
      await user.keyboard("{ArrowRight}");
      expect(screen.getByRole("button", { name: "Delta" })).toHaveFocus();
    },
  },
  {
    name: "ShellBanner",
    component: ShellBanner,
    prop: "items",
    initial: () => [{ title: "Alpha" }, { title: "Bravo" }],
    replacement: () => [
      { title: "Charlie" },
      { title: "Delta", kind: "error" },
    ],
    check: async () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.getByText("Delta")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "1 more" }));
      expect(screen.getByText("Charlie")).toBeInTheDocument();
    },
  },
  {
    name: "Citation",
    component: Citation,
    prop: "sources",
    initial: () => [1, 2],
    replacement: () => [3, 4],
    check: () => {
      expect(
        screen
          .getAllByRole("button", { name: SOURCE_BUTTON })
          .map((number) => number.textContent),
      ).toEqual(["3", "4"]);
    },
  },
  {
    name: "Timeline",
    component: Timeline,
    prop: "items",
    props: { "aria-label": "History" },
    initial: () => [
      { id: "a", titleText: "Alpha" },
      { id: "b", titleText: "Bravo" },
    ],
    replacement: () => [
      { id: "c", titleText: "Charlie" },
      { id: "d", titleText: "Delta" },
    ],
    check: () => {
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.getByText("Charlie")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    },
  },
  {
    name: "TreeView",
    variant: 'checkMode="deep"',
    component: TreeView,
    prop: "checkedIds",
    props: { labelText: "Tree", selectionMode: "checkbox", nodes: treeNodes() },
    // Already cascaded, in a different order than the tree's.
    initial: () => ["a1", "a"],
    replacement: () => ["b1", "b"],
    check: () => {
      expect(treeItem("Bravo")).toHaveAttribute("aria-checked", "true");
      expect(treeItem("Alpha")).toHaveAttribute("aria-checked", "false");
    },
  },
  {
    name: "TreeSelect",
    component: TreeSelect,
    prop: "nodes",
    props: { labelText: "Place" },
    initial: () => treeNodes(),
    replacement: () => [{ id: "c", text: "Charlie" }],
    check: async () => {
      await openMenu();
      expect(screen.getAllByRole("treeitem")).toHaveLength(1);
      await user.click(treeItem("Charlie"));
      expect(screen.getByRole("combobox")).toHaveTextContent("Charlie");
    },
  },
  {
    name: "TreeSelect",
    component: TreeSelect,
    prop: "expandedIds",
    props: { labelText: "Place", nodes: treeNodes() },
    initial: () => ["a"],
    replacement: () => ["b"],
    check: async () => {
      await openMenu();
      expect(treeItem("Bravo")).toHaveAttribute("aria-expanded", "true");
      expect(treeItem("Alpha")).toHaveAttribute("aria-expanded", "false");
    },
  },
  {
    name: "TreeSelect",
    component: TreeSelect,
    prop: "checkedIds",
    props: {
      labelText: "Place",
      selectionMode: "checkbox",
      nodes: treeNodes(),
    },
    // Already cascaded, in a different order than the tree's.
    initial: () => ["a1", "a"],
    replacement: () => ["b1", "b"],
    check: async () => {
      await openMenu();
      const checked = screen.getAllByRole("treeitem", { checked: true });
      expect(checked).toHaveLength(1);
      expect(checked[0]).toHaveAccessibleName("Bravo");
    },
  },
  {
    name: "TreeSelect",
    variant: "checked",
    component: TreeSelect,
    prop: "nodes",
    props: {
      labelText: "Place",
      selectionMode: "checkbox",
      checkedIds: ["a", "a1"],
      expandedIds: ["a"],
    },
    initial: () => treeNodes(),
    replacement: () => [
      {
        id: "a",
        text: "Alpha",
        nodes: [
          { id: "a1", text: "Alpha 1" },
          { id: "a2", text: "Alpha 2" },
        ],
      },
    ],
    check: async () => {
      await openMenu();
      expect(treeItem("Alpha 2")).toHaveAttribute("aria-checked", "true");
    },
  },
];

/** Enforced by `coverage.test.ts`, which fails once the component compares the prop by reference. */
export const NO_REFERENCE_CHECK =
  "recomputed from the prop on every update, with no copy or reference check to go stale";
const OUTPUT = "an output the component writes, not read back";
const PASSED_TO_TREE = "passed to `TreeView`, which has the case";
const INTERNAL = "internal, not exported; covered through its parent";
const STARTING_VALUE = "read once, for the first render";

export const exempt: Exemptions = {
  "ConditionBuilderGroup.path": INTERNAL,
  "MonthCalendarEntries.entries": INTERNAL,
  "AreaChart.hidden": NO_REFERENCE_CHECK,
  "AreaChart.selection": NO_REFERENCE_CHECK,
  "BarChart.hidden": NO_REFERENCE_CHECK,
  "BarChart.selection": NO_REFERENCE_CHECK,
  "ChartColors.names": NO_REFERENCE_CHECK,
  "ComboChart.areas": NO_REFERENCE_CHECK,
  "ComboChart.bars": NO_REFERENCE_CHECK,
  "ComboChart.hidden": NO_REFERENCE_CHECK,
  "ComboChart.lines": NO_REFERENCE_CHECK,
  "ComboChart.secondary": NO_REFERENCE_CHECK,
  "DumbbellChart.data": NO_REFERENCE_CHECK,
  "DumbbellChart.hidden": NO_REFERENCE_CHECK,
  "LollipopChart.hidden": NO_REFERENCE_CHECK,
  "ParetoChart.data": NO_REFERENCE_CHECK,
  "ParetoChart.hidden": NO_REFERENCE_CHECK,
  "WaterfallChart.data": NO_REFERENCE_CHECK,
  "BeeswarmChart.data": NO_REFERENCE_CHECK,
  "BoxplotChart.data": NO_REFERENCE_CHECK,
  "CandlestickChart.data": NO_REFERENCE_CHECK,
  "ChartCandles.candles": NO_REFERENCE_CHECK,
  "MergeLines.tokens": INTERNAL,
  "ChartPriceRows.colored": INTERNAL,
  "ChartPriceRows.points": INTERNAL,
  "StockChart.data": NO_REFERENCE_CHECK,
  "StockChart.indicators": NO_REFERENCE_CHECK,
  "StockChart.overlays": NO_REFERENCE_CHECK,
  "ViolinPlot.data": NO_REFERENCE_CHECK,
  "ChartBoxes.boxes": NO_REFERENCE_CHECK,
  "ChartSlotGroups.shapes": NO_REFERENCE_CHECK,
  "ChartSwarm.swarms": NO_REFERENCE_CHECK,
  "ChartViolins.violins": NO_REFERENCE_CHECK,
  "ChartSpreadRows.points": INTERNAL,
  "WaterfallChart.totals": NO_REFERENCE_CHECK,
  "BumpChart.data": NO_REFERENCE_CHECK,
  "FlameGraph.hidden": NO_REFERENCE_CHECK,
  "IcicleChart.data": NO_REFERENCE_CHECK,
  "IcicleChart.hidden": NO_REFERENCE_CHECK,
  "TreemapChart.data": NO_REFERENCE_CHECK,
  "TreemapChart.hidden": NO_REFERENCE_CHECK,
  "ChartBlocks.blocks": NO_REFERENCE_CHECK,
  "ChartBlocks.heads": NO_REFERENCE_CHECK,
  "MarimekkoChart.data": NO_REFERENCE_CHECK,
  "MarimekkoChart.hidden": NO_REFERENCE_CHECK,
  "ChartNodes.collapsed": NO_REFERENCE_CHECK,
  "ChartNodes.nodes": NO_REFERENCE_CHECK,
  "ParallelBrushes.axes": NO_REFERENCE_CHECK,
  "ParallelBrushes.measures": NO_REFERENCE_CHECK,
  "ParallelCoordinates.data": NO_REFERENCE_CHECK,
  "ParallelCoordinates.dimensions": NO_REFERENCE_CHECK,
  "ParallelCoordinates.hidden": NO_REFERENCE_CHECK,
  "AlluvialChart.data": NO_REFERENCE_CHECK,
  "ArcDiagram.nodes": NO_REFERENCE_CHECK,
  "ArcDiagram.links": NO_REFERENCE_CHECK,
  "ArcDiagram.hidden": NO_REFERENCE_CHECK,
  "GraphCanvas.nodes": NO_REFERENCE_CHECK,
  "GraphCanvas.links": NO_REFERENCE_CHECK,
  "GraphCanvas.collapsed": NO_REFERENCE_CHECK,
  "NodeEditor.nodes": NO_REFERENCE_CHECK,
  "NodeEditor.links": NO_REFERENCE_CHECK,
  "StageMap.nodes": NO_REFERENCE_CHECK,
  "HivePlot.nodes": NO_REFERENCE_CHECK,
  "HivePlot.links": NO_REFERENCE_CHECK,
  "ChordDiagram.data": NO_REFERENCE_CHECK,
  "UpSetPlot.data": NO_REFERENCE_CHECK,
  "UpSetPlot.sets": NO_REFERENCE_CHECK,
  "WordCloudChart.data": NO_REFERENCE_CHECK,
  "WordCloudChart.hidden": NO_REFERENCE_CHECK,
  "RadarChart.data": NO_REFERENCE_CHECK,
  "RadarChart.hidden": NO_REFERENCE_CHECK,
  "ChartPlaces.data": NO_REFERENCE_CHECK,
  "ChartPlaces.points": NO_REFERENCE_CHECK,
  "ChartPlaces.regions": NO_REFERENCE_CHECK,
  "ChoroplethChart.data": NO_REFERENCE_CHECK,
  "ChoroplethChart.features": NO_REFERENCE_CHECK,
  "ChoroplethChart.points": NO_REFERENCE_CHECK,
  "TileGridMap.data": NO_REFERENCE_CHECK,
  "ChartRings.parts": NO_REFERENCE_CHECK,
  "SequenceSunburst.data": NO_REFERENCE_CHECK,
  "SequenceSunburst.hidden": NO_REFERENCE_CHECK,
  "SunburstChart.data": NO_REFERENCE_CHECK,
  "SunburstChart.hidden": NO_REFERENCE_CHECK,
  "OrgChart.data": NO_REFERENCE_CHECK,
  "OrgChart.collapsed": NO_REFERENCE_CHECK,
  "OrgChart.hidden": NO_REFERENCE_CHECK,
  "TreeChart.data": NO_REFERENCE_CHECK,
  "TreeChart.collapsed": NO_REFERENCE_CHECK,
  "CirclePackChart.data": NO_REFERENCE_CHECK,
  "CirclePackChart.hidden": NO_REFERENCE_CHECK,
  "ChartFrame.legend": NO_REFERENCE_CHECK,
  "ChartFrame.stops": NO_REFERENCE_CHECK,
  "ChartTableView.columns": NO_REFERENCE_CHECK,
  "ChartTableView.rows": NO_REFERENCE_CHECK,
  "DivergingBarChart.data": NO_REFERENCE_CHECK,
  "SlopeChart.data": NO_REFERENCE_CHECK,
  "CalendarHeatmap.data": NO_REFERENCE_CHECK,
  "ChartValueAxis.ticks": NO_REFERENCE_CHECK,
  "HorizonChart.data": NO_REFERENCE_CHECK,
  "StateTimeline.data": NO_REFERENCE_CHECK,
  "StateTimeline.columns": NO_REFERENCE_CHECK,
  "StateTimeline.closed": NO_REFERENCE_CHECK,
  "TimelineRows.rows": NO_REFERENCE_CHECK,
  "TimelineRows.columns": INTERNAL,
  "TimelineRows.bands": INTERNAL,
  "EventTimeline.data": NO_REFERENCE_CHECK,
  "StatusGrid.data": NO_REFERENCE_CHECK,
  "GanttChart.data": NO_REFERENCE_CHECK,
  "GanttChart.columns": NO_REFERENCE_CHECK,
  "GanttChart.closed": NO_REFERENCE_CHECK,
  "ForestPlot.data": NO_REFERENCE_CHECK,
  "RidgelineChart.data": NO_REFERENCE_CHECK,
  "ChartWaterfall.totals": NO_REFERENCE_CHECK,
  "ChartWaterfallRows.totals": INTERNAL,
  "ComboChart.selection": NO_REFERENCE_CHECK,
  "BreadcrumbItem.menu": NO_REFERENCE_CHECK,
  "BreadcrumbMenu.items": INTERNAL,
  "BreadcrumbOverflow.items": INTERNAL,
  "BulletChart.bands": NO_REFERENCE_CHECK,
  "CellGraphic.values": NO_REFERENCE_CHECK,
  "Chart.hidden": NO_REFERENCE_CHECK,
  "Chart.secondary": NO_REFERENCE_CHECK,
  "Chart.selection":
    "compared before and after one key press, never kept to go stale",
  "ChatSteps.steps": NO_REFERENCE_CHECK,
  "ChatTask.steps": NO_REFERENCE_CHECK,
  "CidrInput.avoid": NO_REFERENCE_CHECK,
  "CodeEditor.changes": OUTPUT,
  "CodeEditor.matches": OUTPUT,
  "CodeHint.items": NO_REFERENCE_CHECK,
  "ComboBox.items": NO_REFERENCE_CHECK,
  "DataGrid.columns": NO_REFERENCE_CHECK,
  "DataGrid.rows": NO_REFERENCE_CHECK,
  "DataGridSummary.columns": NO_REFERENCE_CHECK,
  "DataGridSummary.rows": NO_REFERENCE_CHECK,
  "CommandPalette.groups": NO_REFERENCE_CHECK,
  "CommandPalette.recent": NO_REFERENCE_CHECK,
  "DataTable.collapsedGroups": NO_REFERENCE_CHECK,
  "DataTable.displayedRowIds": OUTPUT,
  "DataTable.filters": NO_REFERENCE_CHECK,
  "DataTable.highlightedRowIds": NO_REFERENCE_CHECK,
  "DataTable.nonEditableRowIds": NO_REFERENCE_CHECK,
  "DataTable.nonExpandableRowIds": NO_REFERENCE_CHECK,
  "DataTable.nonSelectableRowIds": NO_REFERENCE_CHECK,
  "DataTableDroppedCells.cells": INTERNAL,
  "DataTableDroppedCells.headers": INTERNAL,
  "DataTableEdit.rows": INTERNAL,
  "DataTableEditCells.cells": INTERNAL,
  "DataTableGroupRow.headers": INTERNAL,
  "DataTableReorder.displayedIds": INTERNAL,
  "DataTableReorder.rows": INTERNAL,
  "DataTableReorder.selectedIds": INTERNAL,
  "DataTableRowCells.cells": INTERNAL,
  "DataTableSkeleton.headers": NO_REFERENCE_CHECK,
  "DatePicker.keepOpenFor": NO_REFERENCE_CHECK,
  "DateRangePicker.presets": NO_REFERENCE_CHECK,
  "DonutChart.data": NO_REFERENCE_CHECK,
  "Dropdown.items": NO_REFERENCE_CHECK,
  "EmptyState.suggestions": NO_REFERENCE_CHECK,
  "FileField.accept": NO_REFERENCE_CHECK,
  "FileField.files": NO_REFERENCE_CHECK,
  "FileField.uploads": OUTPUT,
  "FileTree.checkedIds": PASSED_TO_TREE,
  "FileTree.expandedIds": PASSED_TO_TREE,
  "FileTree.matchIds": OUTPUT,
  "FileTree.paths": NO_REFERENCE_CHECK,
  "FileTree.selectedIds": PASSED_TO_TREE,
  "FileUploader.accept": NO_REFERENCE_CHECK,
  "FileUploaderButton.accept": NO_REFERENCE_CHECK,
  "FileUploaderButton.files": NO_REFERENCE_CHECK,
  "FileUploaderDropContainer.accept": NO_REFERENCE_CHECK,
  "FileUploaderDropContainer.files": NO_REFERENCE_CHECK,
  "FileUploaderDropContainer.rejected": NO_REFERENCE_CHECK,
  "FileUploaderRejections.accept": NO_REFERENCE_CHECK,
  "FileUploaderRejections.rejected": NO_REFERENCE_CHECK,
  "FluidForm.actions": NO_REFERENCE_CHECK,
  "Form.actions": NO_REFERENCE_CHECK,
  "FunnelBars.stages": NO_REFERENCE_CHECK,
  "FunnelChart.stages": NO_REFERENCE_CHECK,
  "FunnelCompare.funnels": NO_REFERENCE_CHECK,
  "HeaderSearch.results": NO_REFERENCE_CHECK,
  "HeaderSearchResults.results": INTERNAL,
  "HeaderSearchRichMenuContent.skeletonWidths": INTERNAL,
  "SearchMenuStatus.skeletonWidths": INTERNAL,
  "HeatCell.edges": NO_REFERENCE_CHECK,
  "ListBoxMatch.indices": INTERNAL,
  "ListBoxOptionText.indices": INTERNAL,
  "MultiSelectNames.names": INTERNAL,
  "TreeSelectColumn.rows": INTERNAL,
  "TreeSelectPath.names": INTERNAL,
  "HeatLegend.steps": NO_REFERENCE_CHECK,
  "DotStrip.ticks": NO_REFERENCE_CHECK,
  "DotStrip.values": NO_REFERENCE_CHECK,
  "HeatStrip.values": NO_REFERENCE_CHECK,
  "Heatmap.data": NO_REFERENCE_CHECK,
  "Histogram.data": NO_REFERENCE_CHECK,
  "Histogram.markers": NO_REFERENCE_CHECK,
  "LikertMatrix.statements": NO_REFERENCE_CHECK,
  "LineChart.hidden": NO_REFERENCE_CHECK,
  "RetentionChart.hidden": NO_REFERENCE_CHECK,
  "ChartAnnotations.items": NO_REFERENCE_CHECK,
  "LineChart.selection": NO_REFERENCE_CHECK,
  "LiveSparkline.seed": STARTING_VALUE,
  "MarkdownRuns.runs": INTERNAL,
  "ActivityFeed.mentions": OUTPUT,
  "ActivityFeed.triggers": NO_REFERENCE_CHECK,
  "CommentField.mentions": OUTPUT,
  "CommentField.triggers": NO_REFERENCE_CHECK,
  "CommentItem.triggers": INTERNAL,
  "CommentText.mentions": INTERNAL,
  "CommentThread.mentions": OUTPUT,
  "CommentThread.triggers": NO_REFERENCE_CHECK,
  "Mentions.mentions": OUTPUT,
  "Mentions.triggers": NO_REFERENCE_CHECK,
  "MenuItemGroup.selectedIds": NO_REFERENCE_CHECK,
  "MicroDonut.data": NO_REFERENCE_CHECK,
  "MicroFunnel.stages": NO_REFERENCE_CHECK,
  "MicroHistogram.values": NO_REFERENCE_CHECK,
  "Modal.secondaryButtons": NO_REFERENCE_CHECK,
  "FilterFacet.filters": INTERNAL,
  "ModalFooter.secondaryButtons": NO_REFERENCE_CHECK,
  "LogViewer.matches": OUTPUT,
  "LogViewer.selectedItems": OUTPUT,
  "MultiSelect.sortedItems": OUTPUT,
  "AddressForm.include": NO_REFERENCE_CHECK,
  "FieldRepeater.items": NO_REFERENCE_CHECK,
  "HeaderSwitcher.recentIds": NO_REFERENCE_CHECK,
  "HeaderSwitcherList.items": NO_REFERENCE_CHECK,
  "HeaderSwitcherList.recentIds": NO_REFERENCE_CHECK,
  "HeaderSwitcherRows.runs": NO_REFERENCE_CHECK,
  "PasswordRequirements.requirements": NO_REFERENCE_CHECK,
  "PinCodeInput.code": NO_REFERENCE_CHECK,
  "BreakdownTree.dimensions": NO_REFERENCE_CHECK,
  "BreakdownTree.path": NO_REFERENCE_CHECK,
  "BreakdownTree.rows": NO_REFERENCE_CHECK,
  "ActivityLanes.events": NO_REFERENCE_CHECK,
  "ActivityLanes.lanes": NO_REFERENCE_CHECK,
  "ActivityLanes.markers": NO_REFERENCE_CHECK,
  "ImageViewer.marks": NO_REFERENCE_CHECK,
  "RankBars.data": NO_REFERENCE_CHECK,
  "RunStrip.runs": NO_REFERENCE_CHECK,
  "RunStrip.waits": NO_REFERENCE_CHECK,
  "ScatterChart.data": NO_REFERENCE_CHECK,
  "ScatterChart.hidden": NO_REFERENCE_CHECK,
  "ScatterChart.selection": NO_REFERENCE_CHECK,
  "RecursiveList.nodes": NO_REFERENCE_CHECK,
  "MessageSequence.columns": NO_REFERENCE_CHECK,
  "MessageSequence.messages": NO_REFERENCE_CHECK,
  "MessageSequence.participants": NO_REFERENCE_CHECK,
  "MessageSequence.work": NO_REFERENCE_CHECK,
  "ShortcutProvider.shortcuts": NO_REFERENCE_CHECK,
  "SmallMultiples.data": NO_REFERENCE_CHECK,
  "SpanWaterfall.collapsed": NO_REFERENCE_CHECK,
  "SpanWaterfall.columns": NO_REFERENCE_CHECK,
  "SpanWaterfall.data": NO_REFERENCE_CHECK,
  "SpanWaterfall.markers": NO_REFERENCE_CHECK,
  "Sparkline.values": NO_REFERENCE_CHECK,
  "StackedBar.data": NO_REFERENCE_CHECK,
  "StageCompare.data": NO_REFERENCE_CHECK,
  "Scheduler.items": NO_REFERENCE_CHECK,
  "Scheduler.rows": NO_REFERENCE_CHECK,
  "SelectableTagGroup.selected": NO_REFERENCE_CHECK,
  "StepGrid.groups": NO_REFERENCE_CHECK,
  "StepGrid.items": NO_REFERENCE_CHECK,
  "StepGrid.steps": NO_REFERENCE_CHECK,
  "StepLine.steps": NO_REFERENCE_CHECK,
  "StepLineHeader.labels": NO_REFERENCE_CHECK,
  "Stepper.steps": NO_REFERENCE_CHECK,
  "Stepper.invalidSteps": NO_REFERENCE_CHECK,
  "Stepper.actions": NO_REFERENCE_CHECK,
  "PeoplePicker.items": NO_REFERENCE_CHECK,
  "PeoplePicker.suggestions": NO_REFERENCE_CHECK,
  "PeoplePicker.unresolved": NO_REFERENCE_CHECK,
  "PeoplePicker.value": NO_REFERENCE_CHECK,
  "TagInput.value": NO_REFERENCE_CHECK,
  "TextAnnotations.mentions": OUTPUT,
  "TextAnnotations.triggers": NO_REFERENCE_CHECK,
  "TableColumnMenu.headers": NO_REFERENCE_CHECK,
  "TagSetAllTags.tags": INTERNAL,
  "TagSetOverflow.tags": INTERNAL,
  "ToggleButtonGroup.selected": NO_REFERENCE_CHECK,
  "ToolbarBatchActions.selectedIds": NO_REFERENCE_CHECK,
  "ToolbarColumnSettings.headers": NO_REFERENCE_CHECK,
  "ToolbarColumnSettings.lockedKeys": NO_REFERENCE_CHECK,
  "ToolbarColumnVisibility.headers": NO_REFERENCE_CHECK,
  "ToolbarSearch.filteredRowIds": OUTPUT,
  "ToolbarViews.views": NO_REFERENCE_CHECK,
  "TreeSelect.indeterminateIds": OUTPUT,
  "TreeSelect.path": OUTPUT,
  "TreeSelectRow.indices": INTERNAL,
  "TreeView.indeterminateIds": OUTPUT,
  "TreeView.matchIds": OUTPUT,
  "TreeViewGrid.headers": NO_REFERENCE_CHECK,
  "TabsList.tabs": INTERNAL,
  "TabsReorder.tabs": INTERNAL,
  "TreeViewLevels.nodes": INTERNAL,
  "TreeViewLevels.path": INTERNAL,
  "TreeViewLevels.rows": INTERNAL,
  "TreeViewNodeList.nodes": INTERNAL,
  "TreeViewStickyParents.rows": INTERNAL,
  "UptimeBar.data": NO_REFERENCE_CHECK,
  "UploadList.tasks": NO_REFERENCE_CHECK,
  "VirtualList.items": NO_REFERENCE_CHECK,
  "ThresholdSlider.bins": NO_REFERENCE_CHECK,
  "ThresholdSlider.marks": NO_REFERENCE_CHECK,
  "WaffleChart.data": NO_REFERENCE_CHECK,
  "WinLoss.data": NO_REFERENCE_CHECK,
};
