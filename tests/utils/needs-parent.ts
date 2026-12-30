/**
 * Children that read their parent's context during init and throw without
 * it, on the client as much as on the server. Render them through a parent
 * fixture instead, as `tests/Menu/Menu.ssr.test.ts` does.
 */
export const NEEDS_PARENT = new Set([
  "AccordionItem", // Accordion
  "BreadcrumbItem", // Breadcrumb
  "ChartAnnotations", // Chart
  "ChartAnomalies", // Chart
  "ChartArea", // Chart
  "ChartAxis", // Chart
  "ChartBand", // Chart
  "ChartBars", // Chart
  "ChartBins", // Chart
  "ChartBoxes", // Chart
  "ChartBrush", // Chart
  "ChartCandles", // Chart
  "ChartContours", // Chart
  "ChartDataTable", // Chart
  "ChartDumbbells", // Chart
  "ChartErrorBars", // Chart
  "ChartGrid", // Chart
  "ChartHexbin", // Chart
  "ChartLegend", // Chart
  "ChartLine", // Chart
  "ChartLollipops", // Chart
  "ChartMarker", // Chart
  "ChartPoints", // Chart
  "ChartQuadrants", // Chart
  "ChartReadout", // Chart
  "ChartRuler", // Chart
  "ChartSlotGroups", // Chart
  "ChartSwarm", // Chart
  "ChartThreshold", // Chart
  "ChartToolbar", // Chart
  "ChartTooltip", // Chart
  "ChartTrend", // Chart
  "ChartViolins", // Chart
  "ChartWaterfall", // Chart
  "ChartZoomBar", // Chart
  "ColumnProfile", // DataTable
  "ContextMenuOption", // ContextMenu
  "DatePickerInput", // DatePicker
  "InterstitialScreenBody", // InterstitialScreen
  "InterstitialScreenFooter", // InterstitialScreen
  "InterstitialScreenHeader", // InterstitialScreen
  "MenuItem", // Menu
  "ModalFooter", // ComposedModal
  "ModalHeader", // ComposedModal
  "OverflowMenuItem", // OverflowMenu
  "SearchMenuGroup", // SearchMenu
  "SearchMenuItem", // SearchMenu
  "SelectItem", // Select or TimePickerSelect
  "Switch", // ContentSwitcher
  "SwitchPanel", // ContentSwitcher
  "Tab", // Tabs or TabsVertical
  "TableColumnMenu", // DataTable
  "TableOfContentsItem", // TableOfContents
  "TabContent", // Tabs or TabsVertical
  "TimelineAxis", // DataTable
  "TimelineBar", // DataTable
  "ToolbarMenuItem", // ToolbarMenu
]);
