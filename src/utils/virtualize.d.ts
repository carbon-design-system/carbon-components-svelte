/**
 * Per-option heights indexed by item. An entry that is not a finite,
 * non-negative number means the option has not been measured yet and takes an
 * estimated height instead. Zero is a real height.
 */
export type ItemHeights = ArrayLike<number | undefined>;

export type VirtualizeConfig<
  Item extends Record<string, unknown> = Record<string, unknown>,
> = {
  items: ReadonlyArray<Item>;
  itemHeight: number;
  containerHeight: number;
  scrollTop: number;
  /** @default 3 */
  overscan?: number;
  maxItems?: number;
  /** @default 100 */
  threshold?: number;
  /**
   * Derive offsets from `heights` instead of applying `itemHeight` to every
   * option. Read only while the list is windowed.
   * @default false
   */
  measured?: boolean;
  heights?: ItemHeights;
  /**
   * Signed distance the last scroll moved. The window extends that far past
   * the viewport in the direction of travel, up to one `containerHeight`.
   * @default 0
   */
  scrollDelta?: number;
  /**
   * The tallest list to lay out, in pixels. The list ends at the last item
   * that fits, since a browser lays out only so tall a scroll area.
   */
  maxHeight?: number;
};

export type VirtualizeResult<
  Item extends Record<string, unknown> = Record<string, unknown>,
> = {
  visibleItems: Item[];
  startIndex: number;
  endIndex: number;
  /** Distance from the top of the list to the top of `startIndex`. */
  offsetY: number;
  /** Distance from the top of the list to the bottom of the rendered window. */
  endOffsetY: number;
  totalHeight: number;
  isVirtualized: boolean;
};

export type GetVisibleRangeOptions = {
  scrollTop: number;
  itemHeight: number;
  containerHeight: number;
  itemCount: number;
  /** @default 3 */
  overscan?: number;
  maxItems?: number;
  /**
   * Resolve the range by searching accumulated positions instead of dividing
   * by `itemHeight`, which then serves only as the estimate for options with
   * no entry.
   */
  heights?: ItemHeights;
};

/**
 * The mean of the measured entries in `heights`, or `null` when none are.
 * Outlives the heights it came from: a caller forgetting per-option heights can
 * keep this and hand it back as `virtualListState`'s `estimate`.
 */
export function getMeasuredAverage(
  heights: ItemHeights | undefined,
  count?: number,
): number | null;

/** Compute the `[startIndex, endIndex)` slice of items to render. */
export function getVisibleRange(options: GetVisibleRangeOptions): {
  startIndex: number;
  endIndex: number;
};

/** Render only the visible slice of a fixed-height list. */
export function virtualize<
  Item extends Record<string, unknown> = Record<string, unknown>,
>(options: VirtualizeConfig<Item>): VirtualizeResult<Item>;

export type VirtualListConfig = {
  itemHeight: number;
  containerHeight: number;
  overscan: number;
  threshold: number;
  maxItems: number | undefined;
  measured: boolean;
  /**
   * Keep the rendered items in view during very fast scrolling. Read by the
   * listbox menus.
   */
  optimizeFastScroll: boolean;
};

/** Default virtualization config for listbox-like components. */
export const DEFAULT_VIRTUAL_LIST_CONFIG: VirtualListConfig;

export type VirtualListStateOptions<
  Item extends Record<string, unknown> = Record<string, unknown>,
> = {
  items: ReadonlyArray<Item>;
  scrollTop: number;
  shouldVirtualize: boolean;
  virtualize: boolean | Partial<VirtualListConfig> | undefined;
  defaults?: Partial<VirtualListConfig>;
  /** Read only when the config opts into measuring and the list is windowed. */
  heights?: ItemHeights;
  /**
   * Height to assume for options nothing has measured yet, in place of the
   * config's `itemHeight`. The returned config carries the seed actually used.
   */
  estimate?: number;
  /** Signed distance the last scroll moved. See `VirtualizeConfig`. */
  scrollDelta?: number;
};

export type VirtualListStateResult<
  Item extends Record<string, unknown> = Record<string, unknown>,
> = {
  config: (VirtualListConfig & Record<string, unknown>) | null;
  data: VirtualizeResult<Item> | null;
  itemsToRender: Item[];
};

/** Resolve config, virtualize result, and items to render for a listbox menu. */
export function virtualListState<
  Item extends Record<string, unknown> = Record<string, unknown>,
>(options: VirtualListStateOptions<Item>): VirtualListStateResult<Item>;

export type GetBoundedScrollTopOptions = {
  index: number;
  itemHeight: number;
  containerHeight: number;
  itemCount: number;
  /** Position by accumulated height instead of multiplying by `itemHeight`. */
  heights?: ItemHeights;
};

/** `scrollTop` to place the item at `index` at the top of the viewport, clamped. */
export function getBoundedScrollTop(
  options: GetBoundedScrollTopOptions,
): number;

export type GetItemScrollTopOptions = GetBoundedScrollTopOptions & {
  block: "start" | "center" | "end" | "nearest";
  currentScrollTop: number;
  /** With `block: "start"`, how far below the viewport's top the item goes. */
  offset?: number;
};

/**
 * `scrollTop` to bring the item at `index` into view, clamped. An item taller
 * than the viewport shows its start.
 */
export function getItemScrollTop(options: GetItemScrollTopOptions): number;

export type ScrollHighlightedIntoViewOptions = {
  highlightedIndex: number;
  currentScrollTop: number;
  itemCount: number;
  itemHeight: number;
  containerHeight: number;
  /** @default 3 */
  overscan?: number;
  maxItems?: number;
  heights?: ItemHeights;
};

/**
 * `scrollTop` to bring a keyboard-highlighted item fully into view at the
 * nearest edge, or `null` if it is already fully in view and rendered.
 * Overscan rows count as out of view.
 */
export function scrollHighlightedIntoView(
  options: ScrollHighlightedIntoViewOptions,
): number | null;

export type ScrollSelectedIntoViewOptions = {
  selectedIndex: number;
  itemCount: number;
  itemHeight: number;
  containerHeight: number;
  heights?: ItemHeights;
};

/** `scrollTop` for the selected item on open, or `0` when `selectedIndex < 0`. */
export function scrollSelectedIntoView(
  options: ScrollSelectedIntoViewOptions,
): number;

export type GetMeasuredScrollCorrectionOptions = {
  /** Position the correction is relative to. */
  scrollTop: number;
  itemCount: number;
  /** Seed estimate for unmeasured options. */
  itemHeight: number;
  containerHeight: number;
  /** Per-option heights as they are now. */
  heights: ItemHeights | undefined;
  /** Per-option heights `scrollTop` was computed against. */
  previousHeights: ItemHeights | undefined;
};

/**
 * `getScrollCorrection` for a caller that knows its scroll position but not
 * which option to anchor on: the anchor is the topmost option on screen at
 * `scrollTop`. Returns the delta to add to `scrollTop`.
 */
export function getMeasuredScrollCorrection(
  options: GetMeasuredScrollCorrectionOptions,
): number;

export type GetDropScrollCorrectionOptions = {
  /** Position before the items went. */
  scrollTop: number;
  /** How many items are gone from the start. */
  dropped: number;
  previousCount: number;
  itemCount: number;
  itemHeight: number;
  /** Heights by the old index. */
  previousHeights?: ItemHeights;
  /** Heights by the new index. */
  heights?: ItemHeights;
};

/**
 * The `scrollTop` delta that keeps the topmost item on screen in place once
 * the first `dropped` items are gone from the list.
 */
export function getDropScrollCorrection(
  options: GetDropScrollCorrectionOptions,
): number;

/** Scroll position to reset when a virtualized menu closes. */
export function resetVirtualScrollOnClose(): number;
