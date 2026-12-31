import type { IconComponent } from "./icon-component.js";

/**
 * The icons components draw themselves, named as in `carbon-icons-svelte`.
 * `tests/utils/icon-context.coverage.test.ts` keeps this list in step with
 * the icons `src/` imports.
 */
export type IconName =
  | "Add"
  | "AddComment"
  | "ArrowDown"
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowsVertical"
  | "Attachment"
  | "Calendar"
  | "CaretDown"
  | "CaretLeft"
  | "CaretRight"
  | "Caution"
  | "ChartLineSmooth"
  | "Chat"
  | "Checkbox"
  | "CheckboxCheckedFilled"
  | "Checkmark"
  | "CheckmarkFilled"
  | "CheckmarkOutline"
  | "ChevronDown"
  | "ChevronLeft"
  | "ChevronRight"
  | "ChevronUp"
  | "CircleDash"
  | "CircleFill"
  | "CircleStroke"
  | "Close"
  | "CloseOutline"
  | "Column"
  | "Copy"
  | "Critical"
  | "CriticalSeverity"
  | "DiamondFill"
  | "Document"
  | "Download"
  | "Draggable"
  | "Edit"
  | "EditOff"
  | "Email"
  | "ErrorFilled"
  | "Filter"
  | "FitToScreen"
  | "FitToWidth"
  | "Flow"
  | "Folder"
  | "HelpFilled"
  | "ImageCopy"
  | "ImageDownload"
  | "InProgress"
  | "Incomplete"
  | "Information"
  | "InformationFilled"
  | "InformationSquareFilled"
  | "Launch"
  | "Locked"
  | "Maximize"
  | "LowSeverity"
  | "Maximize"
  | "Menu"
  | "Minimize"
  | "OverflowMenuHorizontal"
  | "OverflowMenuVertical"
  | "Pause"
  | "PauseFilled"
  | "PauseOutline"
  | "PendingFilled"
  | "PinFilled"
  | "Printer"
  | "Redo"
  | "Renew"
  | "Reset"
  | "Play"
  | "Restart"
  | "RowExpand"
  | "Search"
  | "Settings"
  | "Star"
  | "StarFilled"
  | "StopFilledAlt"
  | "Subtract"
  | "Switcher"
  | "TableSplit"
  | "TextFont"
  | "Time"
  | "TrashCan"
  | "UndefinedFilled"
  | "Undo"
  | "UnknownFilled"
  | "Upload"
  | "User"
  | "UserMultiple"
  | "View"
  | "ViewOff"
  | "VolumeUp"
  | "Warning"
  | "WarningAltFilled"
  | "WarningAltInvertedFilled"
  | "WarningFilled"
  | "WarningSquareFilled"
  | "ZoomIn"
  | "ZoomOut";

/** Icons to draw in place of the built-in ones, by name. */
export type IconContext = Partial<
  Record<IconName, Exclude<IconComponent, null>>
>;

/**
 * Swap the icons that components draw themselves, such as a dropdown's
 * `ChevronDown` or a field's `WarningFilled`, for every component in this
 * component and below it. Keys are icon names as in `carbon-icons-svelte`;
 * a name that isn't set keeps the built-in icon. A swapped icon gets the
 * props and classes the built-in one gets, everywhere the library draws
 * it. A nested call adds to the icons set above it. Call during component
 * initialization, such as in the app's root layout.
 */
export function setIconContext(icons: IconContext): void;

/**
 * The icons set by the nearest `setIconContext`, or none. Call during
 * component initialization.
 */
export function getIconContext(): IconContext;
