export type {
  breakpointObserver,
  breakpoints,
  Button as BarrelButton,
  captureFocusTarget,
  createIdScope,
  createTheme,
  DataTable as BarrelDataTable,
  Flag as BarrelFlag,
  floatingPosition,
  focusHandoff,
  formatFileSize,
  formReset,
  fuzzyMatch,
  getAvatarBackgroundColor,
  getInitials,
  getLayoutDirection,
  matchWords,
  preserveFocusSelection,
  rovingFocus,
  shortcut,
  ShortcutHelp as BarrelShortcutHelp,
  ShortcutProvider as BarrelShortcutProvider,
  sticky,
  themeScript,
  ThemeZone as BarrelThemeZone,
  trapFocus,
  useId,
} from "carbon-components-svelte";
import type {
  createAsyncSource,
  createPagedSource,
  dismiss,
  getLocaleContext,
  queryParam,
  setIconContext,
  setLocaleContext,
  setTranslateContext,
} from "carbon-components-svelte";

export type { ErrorBoundary } from "carbon-components-svelte/boundary";
export type {
  AuditFinding,
  audit,
  InspectedElement,
  inspect,
  ThemeGrid,
  ThemeGridSurface,
} from "carbon-components-svelte/devtools";
import { type FlagData, JP } from "carbon-components-svelte/flags";
import { flags, getFlag } from "carbon-components-svelte/flags/all";
import {
  collapse,
  type CollapseOptions,
  duration,
  type DurationToken,
  easing,
  easingCss,
  fade,
  flip,
  fly,
  type FlyParams,
  motion,
  type MotionMode,
  prefersReducedMotion,
  shouldReduceMotion,
  slide,
  type SlideParams,
  type TransitionProp,
} from "carbon-components-svelte/motion";

export type { BreakpointSize } from "carbon-components-svelte/src/Breakpoint/breakpoints.js";
export type { default as Button } from "carbon-components-svelte/src/Button/Button.svelte";
export type { default as ComboBoxSkeleton } from "carbon-components-svelte/src/ComboBox/ComboBoxSkeleton.svelte";
export type { default as DataTable } from "carbon-components-svelte/src/DataTable/DataTable.svelte";
import type { DataTableRow } from "carbon-components-svelte/src/DataTable/DataTable.svelte";

export type { default as LayoutDirection } from "carbon-components-svelte/src/LayoutDirection/LayoutDirection.svelte";
import type { LayoutDirectionProps } from "carbon-components-svelte/src/LayoutDirection/LayoutDirection.svelte";

export type { default as MultiSelectSkeleton } from "carbon-components-svelte/src/MultiSelect/MultiSelectSkeleton.svelte";
export type { default as ShortcutHelp } from "carbon-components-svelte/src/ShortcutProvider/ShortcutHelp.svelte";
export type { default as ShortcutProvider } from "carbon-components-svelte/src/ShortcutProvider/ShortcutProvider.svelte";
export type { ShortcutSpec } from "carbon-components-svelte/src/ShortcutProvider/shortcut-registry.js";
export type {
  CarbonTheme,
  ThemeProps,
  themes,
} from "carbon-components-svelte/src/Theme/Theme.svelte";
export type {
  ContrastWarning,
  CreateThemeOptions,
  CreateThemeResult,
} from "carbon-components-svelte/src/Theme/create-theme.js";
export type { default as ThemeZone } from "carbon-components-svelte/src/ThemeZone/ThemeZone.svelte";
import type { ThemeZoneProps } from "carbon-components-svelte/src/ThemeZone/ThemeZone.svelte";

export type { default as TimePickerSkeleton } from "carbon-components-svelte/src/TimePicker/TimePickerSkeleton.svelte";
export type { HeaderSearchResult } from "carbon-components-svelte/src/UIShell/HeaderSearch.svelte";
import type {
  AsyncSource,
  AsyncState,
  PagedSource,
} from "carbon-components-svelte/src/utils/async-source.js";

export type { DismissParams } from "carbon-components-svelte/src/utils/dismiss.js";
export type {
  FloatingPositionOptions,
  FloatingPositionResult,
} from "carbon-components-svelte/src/utils/floating-position.js";
import type { IconContext } from "carbon-components-svelte/src/utils/icon-context.js";

export type { RovingFocusOptions } from "carbon-components-svelte/src/utils/roving-focus.js";
export type { StickyOptions } from "carbon-components-svelte/src/utils/sticky.js";
import {
  highlight,
  highlightCode,
  type Token,
  tokenize,
  type TokenType,
} from "carbon-components-svelte/syntax";
import type {
  ColorToken,
  colorTokens,
  TypeToken,
  typeTokens,
} from "carbon-components-svelte/tokens";
import {
  categoricalColors,
  onColor,
  type Sparkline as VizSparkline,
  type VizColor,
  vizColor,
} from "carbon-components-svelte/viz";

import "carbon-components-svelte/css/all.css";
import "carbon-components-svelte/css/devtools.css";
import "carbon-components-svelte/css/g100.css";
import "carbon-components-svelte/css/g10.css";
import "carbon-components-svelte/css/g80.css";
import "carbon-components-svelte/css/g90.css";
import "carbon-components-svelte/css/prose-g100.css";
import "carbon-components-svelte/css/prose.css";
import "carbon-components-svelte/css/syntax-tokens-g100.css";
import "carbon-components-svelte/css/syntax-tokens.css";
import "carbon-components-svelte/css/syntax.css";
import "carbon-components-svelte/css/viz-g100.css";
import "carbon-components-svelte/css/viz.css";
import "carbon-components-svelte/css/white.css";

type _AsyncSource = ReturnType<typeof createAsyncSource<string[]>>;
type _AsyncSourceIsStore = AsyncSource<string[]>;
type _AsyncState = AsyncState<string[]>["status"];
type _PagedSource = ReturnType<typeof createPagedSource<number>>;
type _PagedSourceType = PagedSource<number>;
type _DataTableRow = DataTableRow<{ id: string; name: string }>;
type _SetTranslateContext = Parameters<typeof setTranslateContext>[0];
type _SetIconContext = Parameters<typeof setIconContext>[0];
const _icons: IconContext = { ChevronDown: undefined };
type _SetLocaleContext = Parameters<typeof setLocaleContext>[0];
const _locale: _SetLocaleContext = { locale: "de-CH", firstDayOfWeek: 1 };
type _GetLocaleContext = ReturnType<typeof getLocaleContext>;
type _LayoutDirectionProps = LayoutDirectionProps<"section">["dir"];
type _QueryParam = ReturnType<typeof queryParam<string>>;
type _ColorTokenValue = (typeof colorTokens)[ColorToken]["g100"];
type _TypeTokenSize = (typeof typeTokens)[TypeToken]["font-size"];
type _ThemeZoneProps = ThemeZoneProps<"aside">["theme"];
type _DismissParams = Parameters<typeof dismiss>[1];

const _tokens: Token[] | undefined = tokenize("let a", "js");
const _type: TokenType | null | undefined = _tokens?.[0]?.type;
const _html: string | undefined = highlight("let a", "js");
const _action: { destroy: () => void } = highlightCode(document.body, {
  language: "js",
});

const _duration: DurationToken = "moderate02";
const _ms: number = duration[_duration];
const _mode: MotionMode = "expressive";
const _ease: number = easing.exit[_mode](0.5);
const _css: string = easingCss.standard.productive;
const _motion: string = motion("entrance", _mode);
const _reduce: boolean = shouldReduceMotion();
const _reduceStore: () => void = prefersReducedMotion.subscribe(
  (_v: boolean) => {},
);
const _flyParams: FlyParams = { x: 32, y: "1rem", collapse: true };
const _fade: number | undefined = fade(document.body, {
  duration: "fast02",
  easing: "exit",
  reducedMotion: "ignore",
}).duration;
const _slide: number | undefined = slide(document.body, { axis: "x" }).duration;
const _fly: number | undefined = fly(document.body, _flyParams).duration;
const _collapseOptions: CollapseOptions = { open: false, duration: "fast02" };
const _collapse: () => void = collapse(document.body, _collapseOptions).destroy;
const _flip: number | undefined = flip(
  document.body,
  { from: new DOMRect(), to: new DOMRect() },
  { duration: (distance) => distance },
).duration;
const _transitionProps: TransitionProp<SlideParams>[] = [
  undefined,
  true,
  false,
  {},
  { duration: "slow01", axis: "x" },
  { fn: fly, y: 8 },
];
type _VizSparkline = VizSparkline;
const _vizName: VizColor = "cat-03";
const _vizColors: (string | undefined)[] = [
  vizColor(_vizName),
  onColor(_vizName),
  ...categoricalColors(3),
];
const _flag: FlagData = JP;
const _flagByCode: FlagData | undefined = getFlag("JP");
const _flagCode: string = flags.JP.code;
