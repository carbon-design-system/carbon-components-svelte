/**
 * The search menu shows components above sections, so a result's place is
 * its place in its group.
 */
import SEARCH_INDEX from "../src/SEARCH_INDEX.json";
import { createSearch } from "../src/search";
import { type CompactPage, expandSearchIndex } from "../src/search-index";

/** Query, the id it should find, and the place it should reach or beat. */
export const CASES: [query: string, id: string, place: number][] = [
  // A component's name, as typed or split into words.
  ["button", "Button-page", 1],
  ["accordion", "Accordion-page", 1],
  ["modal", "Modal-page", 1],
  ["tooltip", "Tooltip-page", 1],
  ["slider", "Slider-page", 1],
  ["toggle", "Toggle-page", 1],
  ["breadcrumb", "Breadcrumb-page", 1],
  ["grid", "Grid-page", 1],
  ["tabs", "Tabs-page", 1],
  ["checkbox", "Checkbox-page", 1],
  ["search", "Search-page", 1],
  ["pagination", "Pagination-page", 1],
  ["datatable", "DataTable-page", 1],
  ["DataTable", "DataTable-page", 1],
  ["data table", "DataTable-page", 1],
  ["date picker", "DatePicker-page", 1],
  ["multiselect", "MultiSelect-page", 1],
  ["multi select", "MultiSelect-page", 1],
  ["combo box", "ComboBox-page", 1],
  ["file uploader", "FileUploader-page", 1],
  ["text input", "TextInput-page", 1],
  ["number input", "NumberInput-page", 1],
  ["progress bar", "ProgressBar-page", 1],
  ["side panel", "SidePanel-page", 1],
  ["tree view", "TreeView-page", 1],
  ["overflow menu", "OverflowMenu-page", 1],
  ["time picker", "TimePicker-page", 1],
  ["structured list", "StructuredList-page", 1],
  ["inline notification", "InlineNotification-page", 1],
  ["code snippet", "CodeSnippet-page", 1],
  ["ui shell", "UIShell-page", 1],
  // Part of a component's name.
  ["tab", "Tabs-page", 1],
  ["table", "DataTable-page", 3],
  ["picker", "DatePicker-page", 3],
  ["upload", "FileUploader-page", 3],
  ["uploader", "FileUploader-page", 1],
  ["snippet", "CodeSnippet-page", 1],
  ["avatar", "UserAvatar-page", 3],
  ["check", "Checkbox-page", 2],
  ["progress", "ProgressBar-page", 3],
  ["password", "PasswordInput-page", 1],
  ["notification", "InlineNotification-page", 5],
  ["input", "TextInput-page", 5],
  ["date", "DatePicker-page", 3],
  ["copy", "CopyButton-page", 3],
  // A component a page documents with others.
  ["HeaderSearch", "UIShell-page", 1],
  ["SideNav", "UIShell-page", 1],
  ["ProfileMenu", "UIShell-page", 1],
  ["side nav", "UIShellside-navigation", 1],
  ["profile menu", "UIShellprofile-menu", 1],
  ["SelectableTag", "Tag-page", 1],
  ["ToolbarSearch", "Toolbar-page", 2],
  ["skeleton", "SkeletonText-page", 3],
  // Typos.
  ["modl", "Modal-page", 1],
  ["buton", "Button-page", 1],
  ["acordion", "Accordion-page", 1],
  ["checkbx", "Checkbox-page", 1],
  ["dropdwn", "Dropdown-page", 1],
  ["paginaton", "Pagination-page", 1],
  ["sldier", "Slider-page", 1],
  ["toolitp", "Tooltip-page", 2],
  ["datepciker", "DatePicker-page", 2],
  // Other words for a component.
  ["spinner", "Loading-page", 3],
  ["switch", "Toggle-page", 3],
  ["chip", "Tag-page", 3],
  ["autocomplete", "ComboBox-page", 3],
  ["btn", "Button-page", 1],
  ["drawer", "SidePanel-page", 3],
  ["dark mode", "Theme-page", 3],
  ["navigation", "UIShell-page", 5],
  ["snackbar", "ToastNotification-page", 3],
  ["alert", "ToastNotification-page", 3],
  ["snackbar", "NotificationQueue-page", 3],
  ["alert", "InlineNotification-page", 3],
  ["admonition", "Callout-page", 3],
  ["note", "Callout-page", 3],
  ["announcement", "ShellBanner-page", 3],
  ["popup", "Modal-page", 3],
  ["overlay", "Modal-page", 3],
  ["popup", "Dialog-page", 3],
  ["flyout", "Popover-page", 3],
  ["popup", "HoverCard-page", 3],
  ["hint", "Tooltip-page", 3],
  ["info", "Toggletip-page", 3],
  ["help", "Toggletip-page", 3],
  ["lightbox", "ImageViewer-page", 3],
  ["gallery", "ImageViewer-page", 3],
  ["switch", "Toggle-page", 3],
  ["segmented control", "ContentSwitcher-page", 3],
  ["segmented control", "ToggleButtonGroup-page", 3],
  ["wizard", "ProgressIndicator-page", 3],
  ["stepper", "ProgressIndicator-page", 3],
  ["wizard", "Stepper-page", 3],
  ["percent", "ProgressBar-page", 3],
  ["gauge", "Meter-page", 3],
  ["quota", "Meter-page", 3],
  ["gauge", "RadialProgress-page", 3],
  ["busy", "Loading-page", 3],
  ["spinner", "InlineLoading-page", 3],
  ["collapse", "Accordion-page", 3],
  ["collapsible", "Accordion-page", 3],
  ["faq", "Accordion-page", 3],
  ["collapse", "Disclosure-page", 3],
  ["collapsible", "Disclosure-page", 3],
  ["show more", "Disclosure-page", 3],
  ["otp", "PinCodeInput-page", 3],
  ["one-time code", "PinCodeInput-page", 3],
  ["2fa", "PinCodeInput-page", 3],
  ["login", "PasswordInput-page", 3],
  ["multiline", "TextArea-page", 3],
  ["spinbutton", "NumberInput-page", 3],
  ["quantity", "NumberInput-page", 3],
  ["kebab", "OverflowMenu-page", 3],
  ["three dots", "OverflowMenu-page", 3],
  ["ellipsis", "OverflowMenu-page", 3],
  ["cmdk", "CommandPalette-page", 3],
  ["spotlight", "CommandPalette-page", 3],
  ["quick actions", "CommandPalette-page", 3],
  ["listbox", "Dropdown-page", 3],
  ["dropdown", "Select-page", 3],
  ["cascader", "TreeSelect-page", 3],
  ["tz", "TimezonePicker-page", 3],
  ["gmt", "TimezonePicker-page", 3],
  ["separator", "Divider-page", 3],
  ["hr", "Divider-page", 3],
  ["flex", "Stack-page", 3],
  ["spacing", "Stack-page", 3],
  ["padding", "Box-page", 3],
  ["columns", "CssGrid-page", 3],
  ["elevation", "Layer-page", 3],
  ["teleport", "Portal-page", 3],
  ["popper", "FloatingPortal-page", 3],
  ["h1", "Heading-page", 3],
  ["ul", "UnorderedList-page", 3],
  ["bullets", "UnorderedList-page", 3],
  ["ol", "OrderedList-page", 3],
  ["key value", "DescriptionList-page", 3],
  ["anchor", "Link-page", 3],
  ["href", "Link-page", 3],
  ["ellipsis", "Truncate-page", 3],
  ["clamp", "Truncate-page", 3],
  ["hotkey", "Kbd-page", 3],
  ["syntax highlighting", "CodeSnippet-page", 3],
  ["navbar", "UIShell-page", 3],
  ["sidebar", "UIShell-page", 3],
  ["hamburger", "UIShell-page", 3],
  ["topbar", "UIShell-page", 3],
  ["toc", "TableOfContents-page", 3],
  ["scrollspy", "TableOfContents-page", 3],
  ["path", "Breadcrumb-page", 3],
  ["pager", "PaginationNav-page", 3],
  ["paging", "Pagination-page", 3],
  // A section of a page.
  ["multiselect basic", "MultiSelectbasic", 1],
  ["data table sorting", "DataTablesorting", 1],
  ["button icons", "Buttonicons", 1],
];

if (import.meta.main) {
  const search = createSearch(expandSearchIndex(SEARCH_INDEX as CompactPage[]));
  const misses: string[] = [];
  for (const [query, id, place] of CASES) {
    const results = search(query).slice(0, 10);
    const isComponent = id.endsWith("-page");
    const group = results.filter((r) => r.isComponent === isComponent);
    const actual = group.findIndex((result) => result.id === id) + 1;
    if (actual === 0 || actual > place) {
      const top = group.slice(0, 3).map((result) => result.id);
      misses.push(
        `  ${JSON.stringify(query)}: ${id} at ${actual || "none"} (want ≤ ${place}); top: ${top.join(", ") || "none"}`,
      );
    }
  }
  console.log(`${CASES.length - misses.length}/${CASES.length} queries pass`);
  if (misses.length > 0) {
    console.log(misses.join("\n"));
    process.exitCode = 1;
  }
}
