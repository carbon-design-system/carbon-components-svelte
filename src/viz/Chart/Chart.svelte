<script>
  /**
   * @template [T=any]
   */

  /**
   * Row and event types are written inline: a typedef cannot carry the
   * generic into the generated declarations.
   * @restProps {figure}
   * @event {{ datum: T; series: string | number; index: number; key: string | number | undefined; originalEvent: Event; selection: Array<{ series: string | number; index: number; key?: string | number }> }} select Fires when the focused datum is activated by click, Enter, or Space.
   * @event {{ range: [number, number] | null }} brush Fires when a `ChartBrush` drag ends or the brush clears.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another x, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   * @slot {{}} toolbar
   * @slot {{}} actions
   * @slot {{}} tooltip
   * @slot {{}} legend
   * @slot {{}} table
   * @slot {{}} empty
   * @slot {{}} error
   * @slot {{}} zoom
   */

  /**
   * Specify the rows, in long format: one row per x and series.
   * Reassign the array to update; rows that stream in go through `push`.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the most rows to keep as rows arrive through `push`: the
   * oldest fall off the front, a sliding window. Unset, pushed rows
   * accumulate. Setting `data` starts the window over.
   * @type {number | undefined}
   */
  export let maxRows = undefined;

  /**
   * Specify the x accessor: a property name or a function.
   * Dates make a time axis and strings a categorical one.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the accessor that splits rows into series.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let series = undefined;

  /**
   * Specify what identifies a row within its series, as a property name or
   * a function, so selection and motion follow a datum when rows are added
   * or trimmed. Defaults to the x value.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let key = undefined;

  /**
   * Specify an id, set on the figure and used as the prefix of every id the
   * chart writes into its SVG, such as a clip path or a pattern, so a server
   * render and the client agree. Read once, when the chart is created.
   * @type {string | undefined}
   */
  export let id = undefined;

  /** Specify the title. It names the chart for assistive technology. */
  export let title = "";

  /**
   * Specify where the legend goes: under the plot, or in a column to its
   * right.
   * @type {"bottom" | "right" | "top" | "left"}
   */
  export let legendPosition = "bottom";

  /**
   * Set to `true` to animate bars and points to their new place when the
   * data changes. Off where the user prefers reduced motion.
   */
  export let transition = false;

  /**
   * Specify a line under the title: the unit, the metric's definition, or
   * the period. Read to assistive technology with the title.
   */
  export let subtitle = "";

  /** Specify a longer description, announced after the title */
  export let description = "";

  /**
   * Specify how the keyboard and a screen reader reach the data.
   * `"slider"` is a native range input over the plot, one step per point,
   * which a screen reader reads and a phone's swipe moves without a mode of
   * its own. `"application"` takes every key while the plot has focus.
   * @type {"slider" | "application"}
   */
  export let keyboard = "slider";

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /** Specify the word a screen reader hears after a point is selected */
  export let selectedLabel = "selected";

  /** Specify the height in pixels */
  export let height = 288;

  /**
   * Specify the plot's width-to-height ratio, such as `16 / 9`, for a chart
   * that fills its container: the height then follows the measured width
   * and `height` is ignored. Unset, the height is fixed.
   * @type {number | undefined}
   */
  export let aspectRatio = undefined;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

  /**
   * Override any of the plot margins, in pixels.
   * The left margin otherwise follows the y tick labels.
   * @type {{ top?: number; right?: number; bottom?: number; left?: number } | undefined}
   */
  export let margin = undefined;

  /**
   * Override the x domain, or set to `"nice"` to round a numeric x out to
   * tick values, as a scatter plot wants.
   * @type {[number | Date, number | Date] | "nice" | undefined}
   */
  export let xDomain = undefined;

  /**
   * Specify the y domain: fixed bounds, `"auto"` for the data extent,
   * `"nice"` to round it out to tick boundaries, or `"marks"` to ignore the
   * data and measure only what marks register, as a waterfall's running total.
   * @type {[number, number] | "auto" | "nice" | "marks"}
   */
  export let yDomain = "nice";

  /**
   * Set to `true` when the marks show shares, as `"normalized"` bars and areas
   * do. The y axis runs from 0% to 100%, `yFormat` writes the values, and the
   * tooltip adds the share of each.
   */
  export let shares = false;

  /** Set to `false` to let the y domain exclude zero */
  export let zero = true;

  /**
   * Specify the hidden series keys.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Specify the selected datum. `key` is what identifies it within its
   * series (see the `key` prop); given, the datum is found again by it when
   * the data changes.
   * @type {{ series: string | number; index: number; key?: string | number } | null}
   */
  export let selected = null;

  /**
   * Specify the series that matter. The rest turn gray, in the marks, the
   * legend and the labels. With one series, name the bars that keep its color.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify a fixed color per series key.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the colors of the series. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  /**
   * Specify how y values are written: `Intl.NumberFormat` options or a function.
   * @type {Intl.NumberFormatOptions | ((value: number) => string) | undefined}
   */
  export let yFormat = undefined;

  /**
   * Specify the visible x range, as a `ChartZoomBar` sets it. `null` shows
   * everything. On a category axis the range is category indexes, and may
   * be fractional. Marks are clipped to the plot, and the y axis keeps its full range so values stay comparable
   * while the range moves.
   * @type {[number | Date, number | Date] | null}
   */
  export let zoom = null;

  /**
   * Specify the scale of an x axis of numbers. `"log"` suits values that span
   * orders of magnitude, and spans those above zero. Zero and less have no
   * place on it: they are left out of the plot, and the table still lists
   * them. Times and categories ignore it.
   * @type {"linear" | "log"}
   */
  export let xScale = "linear";

  /**
   * Specify the y scale. `"log"` suits values that span orders of magnitude,
   * and spans those above zero. Zero and less have no place on it: no mark
   * is drawn, and the tooltip and the table still write the value.
   * @type {"linear" | "log"}
   */
  export let yScale = "linear";

  /**
   * Specify the series to plot on a secondary y axis, with its own domain.
   * A `ChartAxis` on the right, or on top of a horizontal chart, reads it.
   * Use it when two series have different units, and never for two series
   * that share one, since the eye compares their heights.
   * @type {ReadonlyArray<string | number>}
   */
  export let secondary = [];

  /**
   * Set to `true` to give every distinct x its own slot, as bars do. The
   * marks that need one ask for it themselves; a preset sets it so the first
   * pass over the rows already has it.
   */
  export let band = false;

  /**
   * Override the secondary y domain. `"nice"` rounds it out to tick values.
   * @type {[number, number] | "auto" | "nice"}
   */
  export let y2Domain = "nice";

  /**
   * Specify how secondary y values are written: `Intl.NumberFormat` options
   * or a function.
   * @type {Intl.NumberFormatOptions | ((value: number) => string) | undefined}
   */
  export let y2Format = undefined;

  /**
   * Override the x tick label format. It gets the x value: a number, a
   * `Date`, or the category.
   * @type {((value: any) => string) | undefined}
   */
  export let xFormat = undefined;

  /**
   * Override the full-precision x label used by tooltips and announcements.
   * It gets the same value as `xFormat`.
   * @type {((value: any) => string) | undefined}
   */
  export let xLabelFormat = undefined;

  /**
   * Specify the orientation. `"horizontal"` runs the x scale down the left
   * side and the y scale along the bottom, for horizontal bars.
   * @type {"vertical" | "horizontal"}
   */
  export let orientation = "vertical";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Set to `true` while the data loads. The plot is covered by a skeleton
   * and the chart is marked busy.
   */
  export let loading = false;

  /** Specify the text shown in place of the plot when there is no data */
  export let emptyText = "No data";

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /**
   * Specify when the data was last fetched, written in the header as
   * "As of …", so stale data says so.
   * @type {Date | number | string | undefined}
   */
  export let asOf = undefined;

  /** Specify the label before the time in the header */
  export let asOfLabel = "As of";

  /**
   * Specify whether to show the chart or its data as a table.
   * The table is the text alternative: every value, reachable without a pointer.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Specify the header of the x column in the data table.
   * Defaults to the name of the `x` field, or to a word for the kind of axis.
   * @type {string | undefined}
   */
  export let xHeader = undefined;

  /** Set to `true` to dispatch `update` after the data or its domain changes */
  export let emitUpdate = false;

  /**
   * Overlay the previous period: every row shifted forward by `period`,
   * milliseconds on a time axis or units on a linear one, becomes a ghost
   * of its series, left out of the legend, and written under its series in
   * the tooltip with the change. Lines and areas draw it dashed, and grouped
   * bars lighter. A stack has no place for it, so only the tooltip has it.
   * `label` is the suffix on the ghost's name.
   * @type {{ period: number; label?: string } | null}
   */
  export let compare = null;

  /**
   * Share hover with every other chart that has the same id, so a dashboard
   * shows one crosshair across all of them. The charts should share an x axis.
   * @type {string | undefined}
   */
  export let syncId = undefined;

  /**
   * Set to `false` to hide the reset button in the header. It shows only
   * while a zoom, a brush, or a selection is set, and clears all three.
   */
  export let reset = true;

  /** Specify the label of the reset button */
  export let resetLabel = "Reset zoom";

  /**
   * Set to `true` to zoom from the plot itself: Ctrl or Cmd with the wheel
   * or a pinch zooms about the pointer, Shift with a drag pans while
   * zoomed, and `+`, `-`, and `0` zoom from the keyboard. Scrolling the page
   * over a chart is left alone.
   */
  export let zoomable = false;

  /**
   * Specify what the channel shares: hover alone by default, or also the
   * zoom range, the brush, the selection, and the series the legend has
   * hidden, so a click in one chart reaches the others.
   * @type {ReadonlyArray<"hover" | "zoom" | "brush" | "selection" | "hidden">}
   */
  export let sync = ["hover"];

  /**
   * Specify the brushed x range, as `ChartBrush` sets it. `null` for none.
   * @type {[number | Date, number | Date] | null}
   */
  export let brush = null;

  /**
   * Specify every selected datum, for multi-select: Shift-click adds to
   * it, a plain click replaces it. `selected` is the last one.
   * @type {ReadonlyArray<{ series: string | number; index: number; key?: string | number }>}
   */
  export let selection = [];

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import {
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { derived, get, writable } from "svelte/store";
  import Button from "../../Button/Button.svelte";
  import BuiltinReset from "../../icons/Reset.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { useId } from "../../utils/id-scope.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { rafThrottle } from "../../utils/raf-throttle.js";
  import { headingOf, toAccessor } from "../utils/accessor.js";
  import { afterFirstPaint } from "../utils/after-first-paint.js";
  import {
    describeChart,
    describePoints,
    SUMMARY_WORDS,
  } from "../utils/describe.js";
  import { exportPlot } from "../utils/export-svg.js";
  import { heightLeft, toggleFullscreen } from "../utils/fullscreen.js";
  import {
    bisectNearest,
    createGridIndex,
    halfSampleInterval,
  } from "../utils/nearest-point.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { createSampleWindow } from "../utils/sample-window.js";
  import { createTooltipTiming } from "../utils/tooltip-timing.js";
  import ChartDataTable from "./ChartDataTable.svelte";
  import ChartNoteMark from "./ChartNoteMark.svelte";
  import { createCanvasLayer } from "./canvas-layer.js";
  import {
    CHART_COLORS_CONTEXT,
    CHART_CONTEXT,
    CHART_SEED_CONTEXT,
  } from "./context.js";
  import {
    buildScales,
    datumAt,
    decorateGroups,
    groupRows,
    leavesDomain,
    resolveDomain,
    sameDomain,
    yScaleOf,
  } from "./model.js";
  import { marksAt, notesAt } from "./notes.js";
  import { shareTexts, withShare } from "./share-texts.js";
  import { joinSync } from "./sync.js";
  import { fromSpace, spacesOf, toSpace } from "./x-space.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const { Reset = BuiltinReset } = getIconContext();

  /** Width used until the container is measured, and on the server. */
  const NOMINAL_WIDTH = 640;

  const groups = writable(
    /** @type {import("./model.js").ChartGroup<T>[]} */ ([]),
  );
  const domain = writable(
    /** @type {import("./model.js").ChartDomain} */ ({
      x: [0, 1],
      y: [0, 1],
      y2: null,
      kind: "linear",
      categories: [],
    }),
  );
  const size = writable({
    width: typeof width === "number" ? width : NOMINAL_WIDTH,
    height,
  });
  const scaleOptions = writable(
    /** @type {import("./model.js").BuildScalesOptions} */ ({}),
  );
  const hover = writable(
    /** @type {import("./context.js").ChartHover<T> | null} */ (null),
  );
  // What last moved the hover: the tooltip waits for a pointer to settle,
  // but a key press shows it at once.
  const hoverOrigin = writable(
    /** @type {"pointer" | "keyboard" | "touch" | "sync"} */ ("pointer"),
  );
  // A click holds the tooltip on its point until Escape, another click, or
  // a press outside the chart.
  const pinned = writable(false);
  // The tooltip's show and hide timing; `ChartTooltip` reads it. Leaving
  // the plot clears the hover only once the tooltip has hidden.
  /** @type {import("../utils/tooltip-timing.js").TooltipTiming} */
  const tooltipTiming = createTooltipTiming(150, {
    onHide: () => clearHover(),
  });
  // Followers on the sync channel hear when the tooltip shows, so theirs
  // show then too rather than before.
  let tooltipShown = false;
  let followingHover = false;
  tooltipTiming.shown.subscribe((value) => {
    tooltipShown = value;
    const current = get(hover);
    if (value && current && !followingHover) {
      channel?.publish({ kind: "hover", x: current.x, shown: true });
    }
  });
  const hiddenStore = writable(hidden);
  /** @type {import("svelte/store").Writable<"ready" | "loading" | "empty" | "error">} */
  const stateStore = writable("ready");
  const overlay = writable(
    /** @type {import("./context.js").ChartOverlay | null} */ (null),
  );
  const viewStore = writable(view);
  const titleStore = writable(title);
  const xHeaderStore = writable("");
  /** @type {import("./context.js").ChartSeed} */
  const preset = getContext(CHART_SEED_CONTEXT)?.() ?? {};
  // A chart in a slot of this one takes nothing from it.
  setContext(CHART_SEED_CONTEXT, undefined);
  const seeded = {
    included: (preset.include ?? []).map((value) => ({
      value,
      axis: /** @type {"y" | "y2"} */ ("y"),
    })),
    limits: preset.limits ?? [],
  };
  const included = writable(
    /** @type {Array<{ value: number, axis: "y" | "y2" }>} */ (seeded.included),
  );
  // What the marks draw that a screen reader can't see, such as a target.
  const limits = writable(
    /** @type {Array<import("./context.js").ChartLimit>} */ (seeded.limits),
  );
  // How many mounted marks need one slot per x, as bars do.
  const bandRequests = writable(0);
  // Whether a mark fills from the baseline, as bars do: a tooltip must not
  // sit over the bodies, not only the tops.
  const banded = derived(bandRequests, ($count) => $count > 0);
  // How many mounted marks want hover to follow the nearest point in both
  // directions, as points do, instead of the nearest x.
  let pointRequests = 0;
  /** How many marks join the names along the x axis. */
  let orderRequests = 0;
  const reserved = writable(
    /** @type {Array<{ side: "top" | "right" | "bottom" | "left", px: number, shared?: string }>} */ ([]),
  );

  const scales = derived(
    [domain, size, scaleOptions],
    ([$domain, $size, $scaleOptions]) =>
      buildScales($domain, $size, $scaleOptions),
  );

  const shareAt = derived([groups, scaleOptions], ([$groups, options]) =>
    options.shares
      ? (/** @type {number} */ x) => shareTexts($groups, x, options.locale)
      : null,
  );

  // A store treats every object as changed, so only write when a number moved.
  /**
   * @param {number | "auto"} nextWidth
   * @param {number} nextHeight
   * @param {boolean} [measured] The width came from the resize observer.
   */
  function resize(nextWidth, nextHeight, measured = false) {
    const current = get(size);
    // A measured width only applies while the chart is sized by its container.
    if (measured && width !== "auto") return;
    const resolved = typeof nextWidth === "number" ? nextWidth : current.width;
    if (current.width === resolved && current.height === nextHeight) return;
    size.set({ width: resolved, height: nextHeight });
  }

  /** @type {ReturnType<typeof joinSync> | null} */
  let channel = null;

  /**
   * Keeps the cursor on its point when the plot changes size around it.
   * @param {typeof $scales} current
   */
  function moveHover(current) {
    const hovered = get(hover);
    if (!hovered) return;
    const px = current.x.map(hovered.x);
    const points = hovered.points.map((point) => ({
      ...point,
      py: yScaleOf(current, point).map(point.y),
    }));
    if (
      px === hovered.px &&
      points.every(({ py }, i) => Object.is(py, hovered.points[i].py))
    ) {
      return;
    }
    hover.set({ ...hovered, px, points });
  }

  /** @param {boolean} [fromSync] A synced chart must not echo back. */
  function clearHover(fromSync = false) {
    if (get(hover) === null) return;
    const publish = !fromSync && !followingHover;
    followingHover = false;
    hover.set(null);
    dispatch("hover", null);
    if (publish) channel?.publish({ kind: "hover", x: null, shown: false });
  }

  // Marks that paint pixels share one canvas behind the SVG.
  const canvasLayer = createCanvasLayer();
  const { count: painterCount, dimming: canvasDims } = canvasLayer;
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: canvasLayer.resize($size.width, $size.height);
  /**
   * @param {typeof $groups} _groups
   * @param {typeof $scales} _scales
   */
  function repaint(_groups, _scales) {
    canvasLayer.invalidate();
  }
  // Anything a painter draws from: the data, the scales, the hidden series.
  $: repaint($groups, $scales);

  // Every id the chart writes, under one prefix: the `id` prop when given,
  // else a document-unique one.
  const idPrefix = id ?? useId("viz-chart");
  let issued = 0;
  const ids = {
    /** @param {string} kind */
    next(kind) {
      issued += 1;
      return `${idPrefix}-${kind}-${issued}`;
    },
  };
  const clipId = `${idPrefix}-clip`;
  const zoomStore = writable(/** @type {[number, number] | null} */ (null));
  // The brushed range in data space, and the keys of the selected data.
  const brushStore = writable(/** @type {[number, number] | null} */ (null));
  const selectedItems = writable(
    /** @type {Array<{ series: string | number; index: number; key?: string | number }>} */ ([]),
  );
  $: selectedItems.set([...selection, ...(selected ? [selected] : [])]);
  // Derived, as the groups are built after a `$:` here would have read them.
  const selectedKeys = derived(
    [selectedItems, groups],
    ([$items, $groups]) =>
      new Set($items.map((item) => identityOf(item, $groups))),
  );
  const rangeSets = writable(
    /** @type {ReadonlyMap<object, ReadonlyMap<string, import("./context.js").ChartRange>>} */ (
      new Map()
    ),
  );
  const ranges = derived(
    rangeSets,
    (sets) => new Map([...sets.values()].flatMap((own) => [...own])),
  );
  // The series the legend is pointing at: the others dim while it is.
  const emphasis = writable(/** @type {string | number | null} */ (null));
  // Whether the marks name every series, so a legend would only repeat it.
  const named = writable(false);
  // What the caller wants to stand out: marks with one series read it.
  const highlightStore = writable(
    /** @type {ReadonlyArray<string | number>} */ ([]),
  );
  $: highlightStore.set(highlight ?? []);
  // The symbol or pattern each series draws with, so the legend can match.
  const shapes = writable(
    /** @type {ReadonlyMap<string | number, { symbol?: import("./shapes.js").Symbol; pattern?: import("./shapes.js").Pattern }>} */ (
      new Map()
    ),
  );
  /**
   * @param {ReadonlyMap<string | number, import("./shapes.js").Symbol | import("./shapes.js").Pattern>} assigned
   * @param {"symbol" | "pattern"} kind
   */
  function setShapes(assigned, kind) {
    shapes.update((current) => {
      const next = new Map(current);
      for (const [key, value] of next) {
        if (value[kind] !== undefined && !assigned.has(key)) {
          const { [kind]: _, ...rest } = value;
          next.set(key, rest);
        }
      }
      for (const [key, value] of assigned) {
        next.set(key, { ...(next.get(key) ?? {}), [kind]: value });
      }
      return next;
    });
  }
  /** @param {number | Date} value */
  const asNumber = (value) => (value instanceof Date ? value.getTime() : value);
  $: asOfText =
    typeof asOf === "string"
      ? asOf
      : asOf === undefined || asOf === null || Number.isNaN(Number(asOf))
        ? ""
        : new Intl.DateTimeFormat(effectiveLocale, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(asOf instanceof Date ? asOf : new Date(asOf));
  /**
   * `"series:key"` of a selected datum. An item from before the data
   * changed, or from outside, may carry no key; its index names it then.
   * @param {{ series: string | number; index: number; key?: string | number }} item
   * @param {ReadonlyArray<import("./model.js").ChartGroup<T>>} current
   */
  function identityOf(item, current) {
    const k =
      item.key ??
      current.find((group) => group.key === item.series)?.keys[item.index] ??
      item.index;
    return `${item.series}:${k}`;
  }

  /**
   * Selected data follow their rows when the data changes: an item is found
   * again by its key, at its new index, or dropped when the row is gone.
   * @param {ReadonlyArray<import("./model.js").ChartGroup<T>>} current
   */
  function followData(current) {
    if (selection.length === 0 && !selected) return;
    const byKey = new Map(current.map((group) => [group.key, group]));
    /** @param {{ series: string | number; index: number; key?: string | number }} item */
    const resolve = (item) => {
      const group = byKey.get(item.series);
      if (!group) return null;
      const k = item.key ?? group.keys[item.index];
      const index = group.keys.indexOf(k);
      if (index === -1) return null;
      return index === item.index && item.key === k
        ? item
        : { series: item.series, index, key: k };
    };
    const next = selection.map(resolve).filter((item) => item !== null);
    const nextSelected = selected ? resolve(selected) : null;
    const same =
      next.length === selection.length &&
      next.every((item, i) => item === selection[i]) &&
      nextSelected === selected;
    if (same) return;
    selection = /** @type {typeof selection} */ (next);
    selected = nextSelected;
  }

  /**
   * Set the brush. A live update, while a drag is in progress, moves the
   * range without telling anyone; the final one fires `brush` and reaches
   * the synced charts.
   * @param {[number, number] | null} range
   * @param {boolean} [live]
   */
  function setBrush(range, live = false) {
    brush = range;
    if (live) return;
    dispatch("brush", { range });
    publishSync({ kind: "brush", range });
  }

  /**
   * Publish on the channel, when the message's kind is one this chart shares.
   * @param {import("./sync.js").SyncMessage} message
   */
  function publishSync(message) {
    if (!sync.includes(message.kind)) return;
    channel?.publish(message);
  }

  /**
   * Select what another chart selected: the same x in the same series, or
   * in the first visible one when this chart lacks that series.
   * @param {Extract<import("./sync.js").SyncMessage, { kind: "selection" }>} message
   */
  function followSelection(message) {
    const current = get(scales);
    const visible = get(groups).filter((group) => !group.hidden);
    /** @type {Array<{ series: string | number; index: number; key?: string | number }>} */
    const keys = [];
    for (const item of message.selection) {
      const x =
        current.kind === "category" && item.category !== undefined
          ? current.categories.indexOf(item.category)
          : item.x;
      const group =
        visible.find((candidate) => candidate.key === item.series) ??
        visible[0];
      if (!group) continue;
      const index = group.xs.indexOf(x);
      if (index !== -1) {
        keys.push({ series: group.key, index, key: group.keys[index] });
      }
    }
    selection = keys;
    selected = keys.at(-1) ?? null;
  }
  // The x range with no zoom applied, which the zoom bar spans.
  /** Whether `fullX` has been set from data, so a brush may be judged by it. */
  let measuredOnce = false;
  const fullX = writable(
    /** @type {{ domain: [number, number]; kind: "time" | "linear" | "category"; log: boolean }} */ ({
      domain: [0, 1],
      kind: "linear",
      log: false,
    }),
  );
  // Marks clip to the plot only while data lies outside it, since the clip
  // also cuts a point on the edge in half.
  const spills = writable(false);
  const clip = derived([zoomStore, spills], ([$zoom, $spills]) =>
    $zoom || $spills ? `url(#${clipId})` : undefined,
  );

  // The brush keeps to the data: clamped when the range moves, dropped when
  // nothing is left under it.
  /**
   * Sync `brushStore` with `brush`, clamping against the measured x domain so
   * an initial brush is preserved until `settle` populates `fullX`.
   * @param {[number | Date, number | Date] | null} range
   */
  function syncBrush(range) {
    const next =
      range && measuredOnce
        ? clampToData([asNumber(range[0]), asNumber(range[1])], get(fullX))
        : null;
    const current = get(brushStore);
    if (
      (next === null) !== (current === null) ||
      (next && current && (next[0] !== current[0] || next[1] !== current[1]))
    ) {
      brushStore.set(next);
    }
    if (range && next === null && measuredOnce) setBrush(null);
  }

  /**
   * @param {[number, number]} range
   * @param {{ domain: [number, number]; kind: string }} full
   * @returns {[number, number] | null}
   */
  function clampToData(range, { domain, kind }) {
    const lo = Math.max(range[0], domain[0]);
    const hi = Math.min(range[1], domain[1]);
    // One category is a range too.
    return lo < hi || (lo === hi && kind === "category") ? [lo, hi] : null;
  }

  /** @param {[number, number] | null} range */
  function setZoom(range) {
    const full = get(fullX).domain;
    // The whole range is no zoom at all.
    /** @type {[number, number] | null} */
    const next =
      range && (range[0] > full[0] || range[1] < full[1])
        ? [range[0], range[1]]
        : null;
    zoom = next;
    publishSync({ kind: "zoom", range: next });
  }

  const fullscreenStore = writable(false);
  /** Plot height while fullscreen, or 0 to use the `height` prop. */
  let fullscreenHeight = 0;
  /** @type {HTMLDivElement | null} */
  let plot = null;

  // The plot takes whatever the title, toolbar, and legend leave of the screen.
  function onFullscreenChange() {
    const on = ref !== null && document.fullscreenElement === ref;
    fullscreenStore.set(on);
    fitFullscreen(on);
  }

  /** @param {boolean} on */
  async function fitFullscreen(on) {
    // The padding of a fullscreen figure comes with its class.
    await tick();
    fullscreenHeight = on && ref && plot ? heightLeft(ref, plot) : 0;
  }
  $: if ($fullscreenStore && view) fitFullscreen(true);

  /**
   * The plot as an image, with the title above and the series below.
   * @param {"svg" | "png"} format
   * @returns {Promise<string | Blob>}
   */
  function exportImage(format) {
    if (!svg || !ref) {
      return Promise.reject(new Error("The chart is not mounted"));
    }
    return exportPlot(svg, ref, format, {
      title,
      underlay: canvasLayer.snapshot() ?? undefined,
      legend: get(groups)
        .filter((group) => !group.hidden)
        .map((group) => ({ label: String(group.key), color: group.color })),
    });
  }

  const writtenStore = writable(
    /** @type {ReadonlyMap<object, ReadonlyArray<import("./context.js").ChartRect>>} */ (
      new Map()
    ),
  );

  const noteLists = writable(
    /** @type {ReadonlyMap<object, ReadonlyArray<import("./context.js").ChartNote>>} */ (
      new Map()
    ),
  );
  const notes = derived(noteLists, (lists) => [...lists.values()].flat());

  // Typed as the published context, so marks and the generated types agree.
  /** @type {import("./context.js").ChartContext<T>} */
  const context = {
    groups,
    scales,
    shareAt,
    size,
    hover,
    hoverOrigin,
    pinned,
    tooltipTiming,
    banded,
    state: stateStore,
    hidden: hiddenStore,
    view: viewStore,
    title: titleStore,
    xHeader: xHeaderStore,
    fullscreen: fullscreenStore,
    zoom: zoomStore,
    fullX,
    clip,
    plotClip: `url(#${clipId})`,
    /** @type {import("./canvas-layer.d.ts").CanvasLayer} */
    canvas: canvasLayer,
    setZoom,
    /** @param {"chart" | "table"} next */
    setView(next) {
      view = next;
    },
    toggleFullscreen: () => toggleFullscreen(ref),
    exportImage,
    /**
     * @param {number} value
     * @param {"y" | "y2"} [axis]
     */
    includeY(value, axis = "y") {
      const entry = { value, axis };
      included.update((list) => [...list, entry]);
      return () => included.update((list) => list.filter((e) => e !== entry));
    },
    /** @param {import("./context.js").ChartLimit} limit */
    describeLimit(limit) {
      limits.update((list) => [...list, limit]);
      return () => limits.update((list) => list.filter((e) => e !== limit));
    },
    /** @param {string | number} key */
    toggleSeries(key) {
      const isHidden = hidden.includes(key);
      const keys = get(groups).map((group) => group.key);
      // Hiding the last visible series would leave an empty chart.
      if (!isHidden && keys.filter((k) => !hidden.includes(k)).length <= 1) {
        return;
      }
      hidden = isHidden ? hidden.filter((k) => k !== key) : [...hidden, key];
      dispatch("legend:toggle", { series: key, hidden: !isHidden });
      publishSync({ kind: "hidden", hidden });
    },
    /** @param {string | number} key */
    isolateSeries(key) {
      const others = get(groups)
        .map((group) => group.key)
        .filter((k) => k !== key);
      const isolated =
        !hidden.includes(key) && others.every((k) => hidden.includes(k));
      // Isolating the isolated series again brings the others back.
      const next = isolated ? [] : others;
      const before = hidden;
      hidden = next;
      for (const k of [key, ...others]) {
        if (before.includes(k) !== next.includes(k)) {
          dispatch("legend:toggle", { series: k, hidden: next.includes(k) });
        }
      }
      publishSync({ kind: "hidden", hidden });
    },
    usePointHover() {
      pointRequests += 1;
      return () => {
        pointRequests -= 1;
      };
    },
    useOrder() {
      orderRequests += 1;
      return () => {
        orderRequests -= 1;
      };
    },
    useBand() {
      bandRequests.update((count) => count + 1);
      return () => bandRequests.update((count) => count - 1);
    },
    /**
     * @param {"top" | "right" | "bottom" | "left"} side
     * @param {number} px
     */
    reserveMargin(side, px, shared) {
      const entry = { side, px, shared };
      reserved.update((list) => [...list, entry]);
      return () => reserved.update((list) => list.filter((e) => e !== entry));
    },
    showAt(xValue) {
      if (xValue === null) return clearHover();
      hoverOrigin.set("pointer");
      hoverAt(xValue);
    },
    brush: brushStore,
    setBrush,
    selectedKeys,
    ids,
    emphasis,
    highlight: highlightStore,
    named,
    spans: writable(
      /** @type {ReadonlyArray<import("./marker-span.js").SpanLabel>} */ ([]),
    ),
    markers: writable(
      /** @type {ReadonlyArray<import("./context.js").ChartMarkerLabel>} */ ([]),
    ),
    overlay,
    shapes,
    setShapes,
    written: derived(writtenStore, (lists) => [...lists.values()].flat()),
    keepClear(key, boxes) {
      const before = get(writtenStore).get(key) ?? [];
      if (boxes.length === 0 && before.length === 0) return;
      writtenStore.update((lists) => new Map(lists).set(key, boxes));
    },
    ranges,
    setRanges(key, own) {
      rangeSets.update((sets) => {
        const next = new Map(sets);
        if (own) next.set(key, own);
        else next.delete(key);
        return next;
      });
    },
    notes,
    setNotes(key, own) {
      const before = get(noteLists).get(key) ?? [];
      if (own.length === 0 && before.length === 0) return;
      noteLists.update((lists) => new Map(lists).set(key, own));
    },
  };
  setContext(CHART_CONTEXT, context);

  $: xAccessor = toAccessor(x);
  $: yAccessor = toAccessor(y);
  // What a tooltip and a data table call a series with no name of its own.
  $: untitledName = headingOf(y) ?? preset.yHeading?.() ?? "Value";
  $: chartName = title || $$restProps["aria-label"] || untitledName;
  // Apart from the accessor, so a new title regroups only a lone series.
  $: loneSeries = series ? "" : chartName;
  $: seriesAccessor = series ? toAccessor(series) : () => loneSeries;
  $: keyAccessor = key === undefined ? undefined : toAccessor(key);
  $: hiddenStore.set(hidden);
  $: viewStore.set(view);
  $: titleStore.set(title);
  // A column header may not be empty, so there is always a fallback.
  $: xHeaderStore.set(
    xHeader ??
      headingOf(x) ??
      { time: "Date", category: "Category", linear: "Value" }[$scales.kind],
  );
  $: scaleOptions.set({
    locale: effectiveLocale,
    margin,
    reserved: $reserved,
    yFormat,
    shares,
    xFormat,
    xLabelFormat,
    y2Domain,
    y2Format,
    orientation,
  });
  // A ratio keeps a chart's shape as its container changes, where a fixed
  // height makes the same series read steep on a phone and flat on a desk.
  const MIN_HEIGHT = 120;
  $: effectiveHeight =
    fullscreenHeight ||
    (aspectRatio
      ? Math.max(MIN_HEIGHT, Math.round($size.width / aspectRatio))
      : height);
  $: resize(width, effectiveHeight);
  // The axis is rounded for as many ticks as a short chart shows, so its last
  // tick is above the highest mark.
  $: yTicks =
    orientation === "horizontal"
      ? 5
      : Math.min(5, Math.max(2, Math.round((effectiveHeight - 36) / 56)));
  // Rows pushed since `data` was last set. Many pushes in one frame become
  // one rebuild, and none happen in a hidden tab.
  /** @type {T[]} */
  let pushed = [];
  let seed = data;
  $: if (data !== seed) {
    seed = data;
    pushed = [];
  }
  const incoming = createSampleWindow({
    capacity: () => maxRows,
    onFlush: (/** @type {T[]} */ batch) => {
      const next = pushed.concat(batch);
      pushed =
        maxRows !== undefined && next.length > maxRows
          ? next.slice(next.length - maxRows)
          : next;
    },
  });
  onMount(() => incoming.mount());
  // The marks have registered the same by now, and follow the data.
  onMount(() => {
    if (seeded.included.length > 0) {
      included.update((list) =>
        list.filter((entry) => !seeded.included.includes(entry)),
      );
    }
    if (seeded.limits.length > 0) {
      limits.update((list) =>
        list.filter((entry) => !seeded.limits.includes(entry)),
      );
    }
  });

  /**
   * Append rows, or one row, after `data`. Rows pushed in one frame draw
   * once, on the next; with `maxRows`, the oldest fall off the front.
   * @param {T | ReadonlyArray<T>} rows
   * @returns {void}
   */
  export function push(rows) {
    incoming.push(Array.isArray(rows) ? rows : [/** @type {T} */ (rows)]);
  }

  $: rows =
    pushed.length === 0
      ? data
      : maxRows !== undefined && data.length + pushed.length > maxRows
        ? data.concat(pushed).slice(data.length + pushed.length - maxRows)
        : data.concat(pushed);
  $: compared = withPrior(
    rows,
    xAccessor,
    yAccessor,
    seriesAccessor,
    keyAccessor,
    compare,
  );
  // Three stages, each costing what its inputs deserve: the rows are read
  // once per data change; colors, hidden flags, and axes cost the series
  // count; the domain costs the series count again. A zoom or a legend
  // toggle never comes back to the rows.
  // A boolean in between, so a mark's band request re-runs nothing when the
  // preset already asked for one.
  $: wantsBand = band || $bandRequests > 0;
  $: grouped = groupRows(compared.rows, {
    x: compared.x,
    y: compared.y,
    series: compared.series,
    key: compared.key,
    ghosts: compared.ghosts,
    band: wantsBand,
    xScale,
    locale: effectiveLocale,
  });
  // Colors a `ChartColors` around the page pinned to series keys, under
  // this chart's own.
  /** @type {import("svelte/store").Readable<Record<string, import("../utils/tokens.js").VizColor>> | undefined} */
  const pageColors = getContext(CHART_COLORS_CONTEXT);
  $: pinned_ = pageColors ? $pageColors : undefined;
  $: mergedColors = pinned_ ? { ...pinned_, ...colors } : colors;
  $: built = decorateGroups(grouped, {
    hidden,
    secondary,
    colors: mergedColors,
    palette,
    highlight,
  });
  $: settle(
    built,
    xDomain,
    shares ? [0, 1] : yDomain,
    zero,
    $included,
    y2Domain,
    yScale,
    xScale,
    zoom,
    yTicks,
  );
  $: syncBrush(brush);
  $: moveHover($scales);

  /**
   * The rows plus, under `compare`, a prior row per row: the same values
   * one period later, under a ghost series name.
   * @param {ReadonlyArray<T>} rows
   * @param {(row: T, index: number) => number | Date | string} xA
   * @param {(row: T, index: number) => number | null | undefined} yA
   * @param {(row: T, index: number) => string | number} sA
   * @param {((row: T, index: number) => string | number) | undefined} kA
   * @param {{ period: number; label?: string } | null} options
   */
  function withPrior(rows, xA, yA, sA, kA, options) {
    if (!options) {
      return { rows, x: xA, y: yA, series: sA, key: kA, ghosts: {} };
    }
    const suffix = options.label ?? " (prior)";
    /** @param {unknown} value */
    const toNumber = (value) =>
      value instanceof Date
        ? value.getTime()
        : typeof value === "number"
          ? value
          : Number.NaN;
    let max = Number.NEGATIVE_INFINITY;
    let dates = false;
    rows.forEach((row, i) => {
      const raw = xA(row, i);
      if (raw instanceof Date) dates = true;
      const value = toNumber(raw);
      if (value > max) max = value;
    });
    /** @type {Record<string, string | number>} */
    const ghosts = {};
    /** @type {Array<{ prior: true; source: T; index: number; x: number; key: string }>} */
    const prior = [];
    rows.forEach((row, i) => {
      const value = toNumber(xA(row, i));
      if (!Number.isFinite(value)) return;
      const shifted = value + options.period;
      if (shifted > max) return;
      const base = sA(row, i);
      const key = `${base}${suffix}`;
      ghosts[key] = base;
      prior.push({ prior: true, source: row, index: i, x: shifted, key });
    });
    /** @param {any} row */
    const isPrior = (row) =>
      row !== null && typeof row === "object" && row.prior === true;
    return {
      rows: /** @type {ReadonlyArray<T>} */ ([...rows, ...prior]),
      /** @type {(row: any, index: number) => number | Date | string} */
      x: (row, i) =>
        isPrior(row) ? (dates ? new Date(row.x) : row.x) : xA(row, i),
      /** @type {(row: any, index: number) => number | null | undefined} */
      y: (row, i) => (isPrior(row) ? yA(row.source, row.index) : yA(row, i)),
      /** @type {(row: any, index: number) => string | number} */
      series: (row, i) => (isPrior(row) ? row.key : sA(row, i)),
      // A ghost row is its source row, one period on.
      /** @type {((row: any, index: number) => string | number) | undefined} */
      key: kA
        ? (row, i) => (isPrior(row) ? kA(row.source, row.index) : kA(row, i))
        : undefined,
      ghosts,
    };
  }

  /**
   * The domain stage: the zoom bar's full range, the zoom clamped to the
   * data, the resolved domain, and what follows a change of either.
   * @param {import("./model.js").BuiltGroups<T>} built
   * @param {any} xD
   * @param {any} yD
   * @param {boolean} includeZero
   * @param {Array<{ value: number, axis: "y" | "y2" }>} include
   * @param {any} y2D
   * @param {"linear" | "log"} scaleKind
   * @param {"linear" | "log"} xScaleKind
   * @param {[number | Date, number | Date] | null} zoomRange
   * @param {number} yTicks
   */
  function settle(
    built,
    xD,
    yD,
    includeZero,
    include,
    y2D,
    scaleKind,
    xScaleKind,
    zoomRange,
    yTicks,
  ) {
    const rows = compared.rows;
    // The zoom bar spans the range with no zoom applied. A category axis
    // has no domain of its own to fix: its bounds are only ever a zoom.
    const category = built.kind === "category";
    const whole = resolveDomain(built, {
      xDomain: category ? undefined : xD,
      xScale: xScaleKind,
    });
    const unzoomed = whole.x;
    const log = whole.xScale === "log";
    const before = get(fullX);
    if (
      before.kind !== built.kind ||
      before.log !== log ||
      before.domain[0] !== unzoomed[0] ||
      before.domain[1] !== unzoomed[1]
    ) {
      fullX.set({ domain: unzoomed, kind: built.kind, log });
    }
    if (rows.length > 0) measuredOnce = true;
    syncBrush(brush);
    let zoomed = zoomRange
      ? /** @type {[number, number]} */ ([
          Number(zoomRange[0]),
          Number(zoomRange[1]),
        ])
      : null;
    // Data that moved from under a zoom, as a sliding window does, leaves it
    // clamped to what is there, or gone when nothing is left under it. The
    // prop follows, so `bind:zoom` agrees with the plot.
    if (zoomed && zoomRange && rows.length > 0) {
      const lo = Math.max(zoomed[0], unzoomed[0]);
      const hi = Math.min(zoomed[1], unzoomed[1]);
      const clamped =
        lo < hi && (lo > unzoomed[0] || hi < unzoomed[1])
          ? /** @type {[number, number]} */ ([lo, hi])
          : null;
      if (
        clamped === null ||
        clamped[0] !== zoomed[0] ||
        clamped[1] !== zoomed[1]
      ) {
        zoomed = clamped;
        zoom =
          clamped && zoomRange[0] instanceof Date
            ? [new Date(clamped[0]), new Date(clamped[1])]
            : clamped;
      }
    }
    const current = get(zoomStore);
    if (
      (zoomed === null) !== (current === null) ||
      (zoomed &&
        current &&
        (zoomed[0] !== current[0] || zoomed[1] !== current[1]))
    ) {
      zoomStore.set(zoomed);
    }
    const marks = {
      include: include.filter((e) => e.axis === "y").map((e) => e.value),
      includeY2: include.filter((e) => e.axis === "y2").map((e) => e.value),
    };
    const next = resolveDomain(built, {
      xDomain: zoomed ?? (category ? undefined : xD),
      yDomain: yD,
      y2Domain: y2D,
      xScale: xScaleKind,
      yScale: scaleKind,
      zero: includeZero,
      yTicks,
      ...marks,
    });
    // Only a fixed domain can leave data out.
    const fixed = Array.isArray(xD) || Array.isArray(yD) || Array.isArray(y2D);
    spills.set(fixed && leavesDomain(built, next, marks));
    groups.set(built.groups);
    followData(built.groups);
    // Publish a new domain only when it plots differently, so an in-range
    // append leaves the scales, axes, and grid alone.
    if (!sameDomain(get(domain), next)) domain.set(next);
    // A local hover follows its row. A continuous synced hover follows the
    // other chart's x, even when this update leaves it without a point.
    const hovered = get(hover);
    if (hovered) {
      const still =
        (followingHover && !category) ||
        built.groups.some(
          (group) =>
            !group.hidden &&
            group.xs[bisectNearest(group.xs, hovered.x)] === hovered.x,
        );
      if (still) {
        hoverAt(hovered.x, { fromSync: followingHover, refresh: true });
      } else {
        clearHover(true);
      }
    }

    updateDetail = { xDomain: next.x, yDomain: next.y, count: rows.length };
  }

  /** @type {{ xDomain: [number, number]; yDomain: [number, number]; count: number } | null} */
  let updateDetail = null;

  // `emitUpdate` is named here so that turning it on dispatches too: Svelte 3
  // and 4 only track what a reactive statement references directly.
  $: if (emitUpdate && updateDetail) announceUpdate(updateDetail);

  /** @param {NonNullable<typeof updateDetail>} detail */
  function announceUpdate(detail) {
    tick().then(() => dispatch("update", detail));
  }

  /** @type {SVGSVGElement} */
  let svg;

  /** @param {HTMLCanvasElement} node */
  function attachCanvas(node) {
    const detach = canvasLayer.attach(node);
    return { destroy: detach };
  }

  onMount(() => () => tooltipTiming.destroy());
  onMount(() => {
    /** @param {Event} event */
    const release = (event) => {
      if (!get(pinned) || ref?.contains(/** @type {Node} */ (event.target)))
        return;
      pinned.set(false);
      clearHover();
    };
    document.addEventListener("pointerdown", release, true);
    return () => document.removeEventListener("pointerdown", release, true);
  });

  // Marks may move once the chart has painted in place, which is after its
  // first measurement when the container sizes it; never on the way in.
  let settled = false;
  /** @type {(() => void) | null} */
  let cancelSettle = null;
  function settleAfterPaint() {
    cancelSettle?.();
    cancelSettle = afterFirstPaint(() => {
      settled = true;
    });
  }
  onMount(() => () => cancelSettle?.());

  onMount(() => {
    if (width !== "auto" || !plot || typeof ResizeObserver === "undefined") {
      settleAfterPaint();
      return;
    }
    // Measure now, so the first paint is at the container's width and not
    // the nominal one, which showed for a frame while the observer's first
    // delivery was on its way. The observer takes over for every change
    // after; in a container with no width yet it also brings the first.
    const initial = Math.round(plot.clientWidth);
    let awaited = initial <= 0;
    if (!awaited) {
      resize(initial, effectiveHeight, true);
      settleAfterPaint();
    }
    return observeResize(plot, (measured) => {
      const rounded = Math.round(measured);
      if (rounded > 0) resize(rounded, effectiveHeight, true);
      if (awaited) {
        awaited = false;
        settleAfterPaint();
      }
    });
  });

  /** @param {string | undefined} id */
  function joinChannel(id) {
    channel?.leave();
    channel = id
      ? joinSync(id, (message) => {
          if (message.kind === "hover") {
            if (get(pinned)) return;
            // The ruler follows at once; the tooltip waits as the source's
            // does, and shows when the source's has.
            hoverOrigin.set(message.shown ? "sync" : "pointer");
            if (message.x === null) clearHover(true);
            else hoverAt(message.x, { fromSync: true });
          } else if (message.kind === "zoom" && sync.includes("zoom")) {
            zoom = message.range;
          } else if (message.kind === "brush" && sync.includes("brush")) {
            brush = message.range;
          } else if (message.kind === "hidden" && sync.includes("hidden")) {
            hidden = [...message.hidden];
          } else if (
            message.kind === "selection" &&
            sync.includes("selection")
          ) {
            followSelection(message);
          }
        })
      : null;
  }

  // Joining subscribes to other charts, which only makes sense in a browser.
  let mounted = false;
  onMount(() => {
    mounted = true;
    return () => channel?.leave();
  });
  $: if (mounted) joinChannel(syncId);

  // Pointer and keyboard share one path, so both get the same ruler,
  // tooltip, and announcement.
  let focusIndex = -1;
  let focusSeries = 0;

  /** How far from the pointer a point may be and still be hovered. */
  const POINT_REACH = 32;

  /** @type {{ groups: unknown; scales: unknown; flat: Array<{ x: number; y: number; g: number; j: number }>; nearest: (x: number, y: number, max?: number) => number } | null} */
  let pointIndex = null;
  /** Position in `pointIndex.flat` of the keyboard focus. */
  let focusPoint = -1;

  // Built on first use and kept until the groups or the scales change, so a
  // pointer move costs one grid lookup.
  function getPointIndex() {
    const currentGroups = get(groups);
    const current = get(scales);
    if (
      pointIndex &&
      pointIndex.groups === currentGroups &&
      pointIndex.scales === current
    ) {
      return pointIndex;
    }
    /** @type {Array<{ x: number; y: number; g: number; j: number }>} */
    const flat = [];
    currentGroups.forEach((group, g) => {
      if (group.hidden) return;
      for (let j = 0; j < group.xs.length; j++) {
        const along = current.x.map(group.xs[j]);
        const across = yScaleOf(current, group).map(group.ys[j]);
        if (!Number.isFinite(along) || !Number.isFinite(across)) continue;
        flat.push(
          current.horizontal
            ? { x: across, y: along, g, j }
            : { x: along, y: across, g, j },
        );
      }
    });
    // Reading order, so the arrow keys sweep across the plot.
    flat.sort((a, b) => a.x - b.x || a.y - b.y);
    pointIndex = {
      groups: currentGroups,
      scales: current,
      flat,
      nearest: createGridIndex(flat, POINT_REACH).nearest,
    };
    return pointIndex;
  }

  /** @param {number} at Position in the point index, or -1 to clear. */
  function hoverPoint(at) {
    const index = getPointIndex();
    const entry = index.flat[at];
    if (!entry) return clearHover();
    const group = get(groups)[entry.g];
    const previous = get(hover);
    if (
      !followingHover &&
      previous &&
      previous.points.length === 1 &&
      previous.points[0].series === group.key &&
      previous.points[0].index === entry.j
    ) {
      return;
    }
    const current = get(scales);
    const point = {
      series: group.key,
      datum: datumAt(group, entry.j),
      index: entry.j,
      x: group.xs[entry.j],
      y: group.ys[entry.j],
      py: yScaleOf(current, group).map(group.ys[entry.j]),
      axis: group.axis,
      color: group.color,
    };
    followingHover = false;
    hover.set({ x: point.x, px: current.x.map(point.x), points: [point] });
    dispatch("hover", {
      x: point.x,
      points: [
        {
          datum: point.datum,
          series: point.series,
          index: point.index,
          y: point.y,
        },
      ],
    });
  }

  /**
   * @param {number} xValue
   * @param {{ fromSync?: boolean; refresh?: boolean }} [options]
   */
  function hoverAt(xValue, { fromSync = false, refresh = false } = {}) {
    const current = get(scales);
    const sharedX = fromSync && current.kind !== "category";
    const log = current.xScale === "log";
    /** @param {number} value */
    const placeOf = (value) => toSpace(log, value);
    /** @param {number[]} xs @param {number} value */
    const nearestTo = (xs, value) =>
      bisectNearest(spacesOf(log, xs), placeOf(value));
    const visible = get(groups).filter(
      (group) => !group.hidden && group.xs.length > 0,
    );
    /** @type {number | null} */
    let x = sharedX ? xValue : null;
    if (!sharedX) {
      for (const group of visible) {
        const candidate = group.xs[nearestTo(group.xs, xValue)];
        const at = placeOf(xValue);
        if (
          x === null ||
          Math.abs(placeOf(candidate) - at) < Math.abs(placeOf(x) - at)
        ) {
          x = candidate;
        }
      }
    }
    if (x === null) return clearHover(fromSync || refresh);

    const previous = get(hover);
    if (!refresh && previous?.x === x && followingHover === fromSync) return;
    const px = current.x.map(x);
    if (sharedX) {
      const { plot, horizontal } = current;
      const lo = horizontal ? plot.y0 : plot.x0;
      const hi = horizontal ? plot.y1 : plot.x1;
      if (px < lo || px > hi) return clearHover(true);
    }

    const sampleXAt = sharedX ? preset.syncHoverSampleX : undefined;
    const targetX = sampleXAt ? sampleXAt(x) : x;
    const points = [];
    for (const group of visible) {
      if (targetX === undefined) break;
      const index = nearestTo(group.xs, targetX);
      const sampleX = group.xs[index];
      const y = group.ys[index];
      if (!Number.isFinite(y)) continue;
      if (
        sampleX !== targetX &&
        !(
          sharedX &&
          !sampleXAt &&
          Math.abs(placeOf(sampleX) - placeOf(x)) <=
            halfSampleInterval(spacesOf(log, group.xs))
        )
      ) {
        continue;
      }
      points.push({
        series: group.key,
        datum: datumAt(group, index),
        index,
        x: sampleX,
        y,
        py: yScaleOf(current, group).map(y),
        axis: group.axis,
        color: group.color,
      });
    }
    followingHover = fromSync;
    hover.set({ x, px, points });
    if (!fromSync && !refresh)
      channel?.publish({ kind: "hover", x, shown: tooltipShown });
    dispatch("hover", {
      x,
      points: points.map(({ datum, series: key, index, y: value }) => ({
        datum,
        series: key,
        index,
        y: value,
      })),
    });
  }

  const onPointerMove = rafThrottle((...args) => {
    const event = /** @type {PointerEvent} */ (args[0]);
    if (onPanMove(event)) return;
    if (!svg || get(pinned)) return;
    // Back over the plot: a pending hide from leaving is off.
    tooltipTiming.enter();
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    hoverOrigin.set(
      event.pointerType === "touch" || event.pointerType === "pen"
        ? "touch"
        : "pointer",
    );
    const current = get(scales);
    if (pointRequests > 0) {
      const sx = ((event.clientX - rect.left) / rect.width) * get(size).width;
      const sy = ((event.clientY - rect.top) / rect.height) * get(size).height;
      const at = getPointIndex().nearest(sx, sy, POINT_REACH);
      focusPoint = at;
      return hoverPoint(at);
    }
    // The x scale runs down the plot when the chart is horizontal.
    const px = current.horizontal
      ? ((event.clientY - rect.top) / rect.height) * get(size).height
      : ((event.clientX - rect.left) / rect.width) * get(size).width;
    const [from, to] = current.horizontal
      ? [current.plot.y0, current.plot.y1]
      : [current.plot.x0, current.plot.x1];
    hoverAt(current.x.invert(Math.min(to, Math.max(from, px))));
  });

  /**
   * Moving onto the tooltip keeps it open, so its content can be read and
   * selected (WCAG 1.4.13). The tooltip clears hover when the pointer leaves it.
   */
  function onPointerLeave() {
    if (get(pinned)) return;
    tooltipTiming.leave();
  }

  /**
   * A tap has no hover before it, so it reads the point under the finger.
   * @param {PointerEvent} event
   */
  function onPointerDown(event) {
    panned = false;
    if (onPanStart(event)) return;
    if (event.pointerType !== "mouse") onPointerMove(event);
  }

  /**
   * The x range the plot shows, zoomed or not, in data units.
   * @returns {[number, number]}
   */
  function shownRange() {
    const current = get(zoomStore);
    return current ? [current[0], current[1]] : get(fullX).domain;
  }

  /**
   * Zoom the shown range by `factor` about `anchor`, kept inside the data.
   * @param {number} factor Under 1 zooms in.
   * @param {number} [anchor] A data x; the middle by default.
   */
  function zoomBy(factor, anchor) {
    const { domain: ends, log } = get(fullX);
    /** @param {number} value */
    const placeOf = (value) => toSpace(log, value);
    const [lo, hi] = shownRange().map(placeOf);
    const full = ends.map(placeOf);
    const at = anchor === undefined ? (lo + hi) / 2 : placeOf(anchor);
    const minSpan = (full[1] - full[0]) / 1000;
    const span = Math.max(minSpan, (hi - lo) * factor);
    let from = at - (at - lo) * (span / (hi - lo));
    let to = from + span;
    if (from < full[0]) {
      to += full[0] - from;
      from = full[0];
    }
    if (to > full[1]) {
      from -= to - full[1];
      to = full[1];
    }
    setZoom([
      fromSpace(log, Math.max(full[0], from), ends),
      fromSpace(log, Math.min(full[1], to), ends),
    ]);
  }

  /** @param {WheelEvent} event */
  function onWheel(event) {
    if (!zoomable || !(event.ctrlKey || event.metaKey) || !svg) return;
    event.preventDefault();
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const current = get(scales);
    const box = svg.viewBox.baseVal;
    const px = current.horizontal
      ? ((event.clientY - rect.top) / rect.height) * box.height
      : ((event.clientX - rect.left) / rect.width) * box.width;
    zoomBy(Math.exp(event.deltaY * 0.002), current.x.invert(px));
  }

  // Shift with a drag pans the zoom window across the data.
  /** @type {{ pointerId: number; at: number; range: [number, number] } | null} */
  let pan = null;
  /** Whether the click to come is the end of a pan. */
  let panned = false;

  /** @param {PointerEvent} event */
  function onPanStart(event) {
    if (!zoomable || !event.shiftKey || !get(zoomStore) || !svg) return false;
    pan = {
      pointerId: event.pointerId,
      at: event.clientX,
      range: shownRange(),
    };
    svg.setPointerCapture(event.pointerId);
    return true;
  }

  /** @param {PointerEvent} event */
  function onPanMove(event) {
    if (!pan || !svg) return false;
    const rect = svg.getBoundingClientRect();
    const { domain: ends, log } = get(fullX);
    /** @param {number} value */
    const placeOf = (value) => toSpace(log, value);
    const full = ends.map(placeOf);
    const [lo, hi] = pan.range.map(placeOf);
    const perPixel = (hi - lo) / Math.max(1, rect.width);
    let shift = -(event.clientX - pan.at) * perPixel;
    shift = Math.max(full[0] - lo, Math.min(full[1] - hi, shift));
    zoom = [fromSpace(log, lo + shift, ends), fromSpace(log, hi + shift, ends)];
    return true;
  }

  /** @param {PointerEvent} event */
  function onPanEnd(event) {
    if (!pan) return;
    svg?.releasePointerCapture(event.pointerId);
    panned = Math.abs(event.clientX - pan.at) >= 3;
    pan = null;
    setZoom(get(zoomStore));
  }

  /** Whether anything is set that the reset button would clear. */
  $: resettable =
    $zoomStore !== null || $brushStore !== null || $selectedKeys.size > 0;

  function resetAll() {
    if (get(zoomStore) !== null) setZoom(null);
    if (get(brushStore) !== null) setBrush(null);
    if (selection.length > 0 || selected) {
      selection = [];
      selected = null;
    }
  }

  /** @param {MouseEvent} event */
  function onClick(event) {
    if (panned) return;
    selectCurrent(event);
    if (get(pinned)) pinned.set(false);
    else if (get(hover)) pinned.set(true);
  }

  /** The series that the arrow keys go through. */
  function steppedSeries() {
    return get(groups).filter((group) => !group.hidden && group.xs.length > 0);
  }

  /**
   * The point of the series that the arrow keys are on, or else the first.
   * @param {import("./context.js").ChartHover<T> | null} current
   */
  function focusedPoint(current) {
    const visible = steppedSeries();
    const key = visible[Math.min(focusSeries, visible.length - 1)]?.key;
    return (
      current?.points.find((point) => point.series === key) ??
      current?.points[0]
    );
  }

  /** @param {Event} event */
  function selectCurrent(event) {
    const current = get(hover);
    const point = focusedPoint(current);
    if (!point) return;
    const all = get(groups);
    const key = {
      series: point.series,
      index: point.index,
      key: all.find((group) => group.key === point.series)?.keys[point.index],
    };
    const sameAs = (/** @type {(typeof selection)[number]} */ item) =>
      identityOf(item, all) === identityOf(key, all);
    // Shift adds to or removes from the selection; a plain press replaces it.
    const additive = "shiftKey" in event && Boolean(event.shiftKey);
    const already = selection.some(sameAs);
    if (additive && already) {
      selection = selection.filter((item) => !sameAs(item));
      selected = selection.at(-1) ?? null;
    } else {
      selection = additive ? [...selection, key] : [key];
      selected = key;
    }
    dispatch("select", {
      datum: point.datum,
      series: point.series,
      index: point.index,
      key: key.key,
      originalEvent: event,
      selection,
    });
    const scale = get(scales);
    const byKey = new Map(get(groups).map((group) => [group.key, group]));
    publishSync({
      kind: "selection",
      selection: selection.flatMap((item) => {
        const group = byKey.get(item.series);
        const x = group?.xs[item.index];
        if (x === undefined) return [];
        return [
          {
            x,
            series: item.series,
            category:
              scale.kind === "category" ? scale.categories[x] : undefined,
          },
        ];
      }),
    });
  }

  /**
   * Points have no shared x to step along, so the arrow keys sweep through
   * them in reading order.
   * @param {KeyboardEvent} event
   */
  function onPointKeydown(event) {
    const last = getPointIndex().flat.length - 1;
    if (last < 0) return;
    hoverOrigin.set("keyboard");
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        focusPoint = Math.min(last, focusPoint + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        focusPoint = Math.max(0, focusPoint - 1);
        break;
      case "Home":
        focusPoint = 0;
        break;
      case "End":
        focusPoint = last;
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectCurrent(event);
        return;
      case "Escape":
        focusPoint = -1;
        pinned.set(false);
        clearHover();
        if (brush) setBrush(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    hoverPoint(Math.max(0, focusPoint));
  }

  /**
   * The x the brush grew from, while Shift and an arrow key extend it.
   * @type {number | null}
   */
  let brushAnchor = null;

  /** @param {KeyboardEvent} event */
  function onKeydown(event) {
    if (zoomable) {
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        return zoomBy(0.5);
      }
      if (event.key === "-") {
        event.preventDefault();
        return zoomBy(2);
      }
      if (event.key === "0" && get(zoomStore)) {
        event.preventDefault();
        return setZoom(null);
      }
    }
    if (pointRequests > 0) return onPointKeydown(event);
    const visible = steppedSeries();
    if (visible.length === 0) return;
    hoverOrigin.set("keyboard");
    const group = visible[Math.min(focusSeries, visible.length - 1)];
    const last = group.xs.length - 1;

    // Arrow keys follow the screen: along the x scale moves between points,
    // across it between series.
    const flipped = get(scales).horizontal;
    const [next, previous, seriesNext, seriesPrevious] = flipped
      ? ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"]
      : ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"];
    const wasAt = focusIndex < 0 ? 0 : Math.min(last, focusIndex);

    switch (event.key) {
      case next:
        focusIndex = Math.min(last, focusIndex + 1);
        break;
      case previous:
        focusIndex = Math.max(0, focusIndex - 1);
        break;
      case "Home":
        focusIndex = 0;
        break;
      case "End":
        focusIndex = last;
        break;
      case seriesNext:
        focusSeries = (focusSeries + 1) % visible.length;
        break;
      case seriesPrevious:
        focusSeries = (focusSeries - 1 + visible.length) % visible.length;
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectCurrent(event);
        return;
      case "Escape":
        focusIndex = -1;
        brushAnchor = null;
        pinned.set(false);
        clearHover();
        if (brush) setBrush(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    if (focusIndex < 0) focusIndex = 0;
    const target = visible[Math.min(focusSeries, visible.length - 1)];
    // Shift with an arrow along the x scale grows a brush from where the
    // focus was, the keyboard's drag.
    if (event.shiftKey && (event.key === next || event.key === previous)) {
      if (brushAnchor === null) brushAnchor = group.xs[wasAt];
      const at = target.xs[Math.min(focusIndex, target.xs.length - 1)];
      setBrush([Math.min(brushAnchor, at), Math.max(brushAnchor, at)]);
    } else {
      brushAnchor = null;
    }
    hoverAt(target.xs[Math.min(focusIndex, target.xs.length - 1)]);
  }

  const summaryId = ids.next("summary");
  // Bars and points have no order over names, as a line through them has.
  $: ordered =
    $scales.kind !== "category" ||
    $scales.bandValues !== undefined ||
    orderRequests > 0 ||
    !(wantsBand || pointRequests > 0);
  $: ownWords = typeof summary === "object" ? summary : undefined;
  $: summaryText =
    summary && !loading && !error && !empty
      ? [
          pointRequests === 0 || $scales.kind === "category"
            ? describeChart($groups, {
                xLabel: $scales.xLabel,
                yValue: $scales.yValue,
                y2Value: $scales.y2Value,
                ordered,
                shareAt: $shareAt,
                words: ownWords,
                locale: effectiveLocale,
              })
            : describePoints($groups, {
                xName: $xHeaderStore,
                yName: preset.yName?.() ?? untitledName,
                xLabel: $scales.xLabel,
                yValue: $scales.yValue,
                words: ownWords,
                locale: effectiveLocale,
              }),
          ...$limits.map((limit) =>
            sayLimit(limit, $scales, words, $shareAt !== null),
          ),
        ]
          .filter(Boolean)
          .join(" ")
      : "";
  $: words = {
    ...SUMMARY_WORDS,
    ...ownWords,
  };

  /**
   * @param {import("./context.js").ChartLimit} limit
   * @param {typeof $scales} scale
   * @param {typeof words} say
   * @param {boolean} inShares
   */
  function sayLimit(limit, scale, say, inShares) {
    if ("count" in limit) {
      return say.limit(limit.label, String(limit.count), undefined);
    }
    if ("points" in limit) {
      const said = limit.points.map(
        ({ x, y, axis }) =>
          `${scale.xLabel(x)}, ${(axis === "y2" ? scale.y2Value : scale.yValue)(y)}`,
      );
      return say.limit(limit.label, said.join("; "), undefined);
    }
    const { label, from, to, axis } = limit;
    const write =
      axis === "x"
        ? scale.xLabel
        : axis === "y2"
          ? scale.y2Value
          : inShares
            ? scale.yFormat
            : scale.yValue;
    return say.limit(
      label,
      write(from),
      to === undefined ? undefined : write(to),
    );
  }

  $: sliding = keyboard === "slider";
  // The input or the drawing takes the focus, so it carries the name that
  // the page gave the figure.
  $: plotName =
    [title, subtitle, description].filter(Boolean).join(". ") ||
    $$restProps["aria-label"] ||
    undefined;
  $: stops = sliding ? stopsOf($groups, pointRequests, $scales) : [];
  /** What the last key did, where that is not a move to another point. */
  let said = "";
  $: sliderText =
    said ||
    announcement ||
    (stops.length > 0
      ? words.size(
          1,
          stops.length,
          $scales.xLabel(stops[0]),
          $scales.xLabel(stops[stops.length - 1]),
          effectiveLocale,
        )
      : emptyText);

  /**
   * @param {typeof $groups} current
   * @param {number} points
   * @param {typeof $scales} scale
   * @returns {number[]}
   */
  function stopsOf(current, points, scale) {
    const visible = current.filter((group) => !group.hidden);
    if (points > 0) {
      // As many as the arrow keys step through, in their order.
      return visible
        .flatMap((group) => {
          const y = yScaleOf(scale, group);
          return [...group.xs].filter((_, i) =>
            Number.isFinite(y.map(group.ys[i])),
          );
        })
        .sort((a, b) => a - b);
    }
    return [...(visible[Math.min(focusSeries, visible.length - 1)]?.xs ?? [])];
  }

  // Arrow keys are handled on keydown. What arrives here is a swipe or a
  // screen reader's own command to raise or lower the value.
  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  function onSlide(event) {
    said = "";
    let at = Number(event.currentTarget.value);
    // Before the first step the input stands at 0 with nothing read yet, so
    // one step up reads the first point and not the second.
    if (at === 1 && (pointRequests > 0 ? focusPoint : focusIndex) < 0) {
      at = 0;
      event.currentTarget.value = "0";
    }
    hoverOrigin.set("keyboard");
    if (pointRequests > 0) {
      focusPoint = at;
      hoverPoint(at);
    } else {
      focusIndex = at;
      hoverAt(stops[at]);
    }
  }

  /** @param {KeyboardEvent} event */
  function onSliderKeydown(event) {
    const series = focusSeries;
    const before = selection;
    said = "";
    onKeydown(event);
    const current = get(hover);
    const point = focusedPoint(current);
    if (!current || !point) return;
    if (series === focusSeries && before === selection) return;
    // One name is enough: the point as a whole was read on the way here.
    said = `${sayValue(point, current.x, { scale: $scales, lone: titledSeries, around: $ranges, notes: $notes, share: $shareAt })}, ${$scales.xLabel(current.x)}${before === selection ? "" : `, ${selectedLabel}`}`;
  }

  /**
   * One series without a name of its own takes the chart's title, which was
   * read with the chart.
   * @param {{ series: string | number, index: number, y: number, axis?: string }} point
   * @param {number} at
   * @param {{ scale: typeof $scales; lone: string | undefined; around: typeof $ranges; notes: typeof $notes; share: typeof $shareAt }} options
   */
  function sayValue(point, at, { scale, lone, around, notes, share }) {
    const write = point.axis === "y2" ? scale.y2Value : scale.yValue;
    const range = around.get(`${point.series}:${point.index}`);
    const value = [
      withShare(write(point.y), share?.(at).get(point.series)),
      ...(range ? [range.write(write(range.low), write(range.high))] : []),
      ...notesAt(notes, at, point.series),
    ].join(", ");
    return point.series === lone ? value : `${point.series} ${value}`;
  }

  $: empty =
    !loading && !error && $groups.every((group) => group.xs.length === 0);
  $: stateStore.set(
    loading ? "loading" : error ? "error" : empty ? "empty" : "ready",
  );

  // The plot says why there is nothing to show, so it stays until there is.
  $: isTable = view === "table" && !loading && !error && !empty;

  $: titledSeries = $groups.length === 1 ? chartName : undefined;

  // Only the keyboard walk speaks. A pointer sweep would queue a phrase per
  // frame, and charts that share a `syncId` would each repeat it.
  $: announcement =
    $hover && $hoverOrigin === "keyboard"
      ? `${$scales.xLabel($hover.x)}: ${[
          ...$hover.points.map((point) =>
            sayValue(point, $hover.x, {
              scale: $scales,
              lone: titledSeries,
              around: $ranges,
              notes: $notes,
              share: $shareAt,
            }),
          ),
          ...notesAt($notes, $hover.x),
        ].join(", ")}`
      : "";
</script>

<figure
  bind:this={ref}
  class:bx--viz-chart={true}
  class:bx--viz-chart--fullscreen={$fullscreenStore}
  class:bx--viz-chart--legend-right={legendPosition === "right"}
  class:bx--viz-chart--legend-left={legendPosition === "left"}
  class:bx--viz-chart--legend-top={legendPosition === "top"}
  class:bx--viz-chart--error={error}
  class:bx--viz-chart--transition={transition && settled}
  {id}
  on:fullscreenchange={onFullscreenChange}
  aria-busy={loading ? "true" : undefined}
  aria-label={title || undefined}
  {...$$restProps}
>
  <!-- The title shares a row with the toolbar, so it names the figure
       through `aria-label` rather than as a `figcaption`, which must be
       the figure's own child. -->
  <div class:bx--viz-chart__header={true}>
    {#if title || subtitle}
      <div class:bx--viz-chart__heading={true}>
        {#if title}
          <div class:bx--viz-chart__title={true}>{title}</div>
        {/if}
        {#if subtitle}
          <div class:bx--viz-chart__subtitle={true}>{subtitle}</div>
        {/if}
      </div>
    {/if}
    <!-- Freshness, the card's own actions, and the toolbar sit at the end. -->
    <div class:bx--viz-chart__end={true}>
      {#if asOfText}
        <div class:bx--viz-chart__as-of={true}>{asOfLabel} {asOfText}</div>
      {/if}
      {#if reset && resettable}
        <Button
          class="bx--viz-chart__reset"
          kind="ghost"
          size="small"
          icon={Reset}
          iconDescription={resetLabel}
          tooltipPosition="bottom"
          tooltipAlignment="end"
          on:click={resetAll}
        />
      {/if}
      <slot name="actions" />
      <slot name="toolbar" />
    </div>
  </div>
  <!-- The plot stays mounted behind the table, so switching back is instant.
       `focusout` is here since a `blur` listener on an `svg` makes the `svg`
       a tab stop in Chrome. -->
  <div
    bind:this={plot}
    class:bx--viz-chart__plot={true}
    style:height="{$size.height}px"
    hidden={isTable}
    on:focusout={() => {
      said = "";
      clearHover();
    }}
  >
    {#if $painterCount > 0}
      <!-- Bulk marks paint here; the SVG above stays transparent. -->
      <canvas
        class:bx--viz-chart__canvas={true}
        class:bx--viz-chart__canvas--dimmed={$canvasDims && $hover !== null}
        style:height="{$size.height}px"
        aria-hidden="true"
        use:attachCanvas
      ></canvas>
    {/if}
    {#if sliding && stops.length > 0 && !error}
      <input
        type="range"
        dir="ltr"
        class:bx--viz-chart__slider={true}
        min="0"
        max={stops.length - 1}
        value={Math.max(0, pointRequests > 0 ? focusPoint : focusIndex)}
        aria-label={plotName}
        aria-labelledby={plotName ? undefined : $$restProps["aria-labelledby"]}
        aria-valuetext={sliderText}
        aria-describedby={summaryText ? summaryId : undefined}
        on:keydown={onSliderKeydown}
        on:input={onSlide}
      />
    {/if}
    <!-- A chart is one tab stop. Arrow keys move between data points. -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <svg
      bind:this={svg}
      class:bx--viz-chart__svg={true}
      viewBox="0 0 {$size.width} {$size.height}"
      height={$size.height}
      role={sliding ? undefined : "application"}
      aria-roledescription={sliding ? undefined : "chart"}
      aria-hidden={sliding ? "true" : undefined}
      aria-describedby={!sliding && summaryText ? summaryId : undefined}
      aria-label={sliding ? undefined : plotName}
      aria-labelledby={sliding || plotName
        ? undefined
        : $$restProps["aria-labelledby"]}
      tabindex={sliding ? undefined : 0}
      on:pointermove={onPointerMove}
      on:pointerdown={onPointerDown}
      on:pointerup={onPanEnd}
      on:pointercancel={onPanEnd}
      on:pointerleave={onPointerLeave}
      on:wheel={onWheel}
      on:click={onClick}
      on:keydown={onKeydown}
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x={$scales.plot.x0}
            y={$scales.plot.y0}
            width={Math.max(0, $scales.plot.x1 - $scales.plot.x0)}
            height={Math.max(0, $scales.plot.y1 - $scales.plot.y0)}
          />
        </clipPath>
      </defs>
      <slot />
      <!-- The dot of the hovered point covers the mark in the slot. -->
      {#each marksAt($notes, $hover) as mark (mark)}
        <g aria-hidden="true"><ChartNoteMark {mark} /></g>
      {/each}
    </svg>
    {#if $overlay}
      <svelte:component this={$overlay.component} {...$overlay.props} />
    {/if}
    <slot name="tooltip" />
    {#if loading}
      <div
        class:bx--viz-chart__skeleton={true}
        class:bx--skeleton__placeholder={true}
        style:inset="{$scales.plot.y0}px {$size.width - $scales.plot.x1}px {$size.height -
          $scales.plot.y1}px {$scales.plot.x0}px"
      ></div>
    {:else if error}
      <div class:bx--viz-chart__error={true}>
        <slot name="error">{errorText}</slot>
      </div>
    {:else if empty}
      <div class:bx--viz-chart__empty={true}>
        <slot name="empty">{emptyText}</slot>
      </div>
    {/if}
  </div>
  {#if view === "chart"}
    <slot name="zoom" />
  {/if}
  {#if isTable}
    <div class:bx--viz-chart__table={true} style:max-height="{$size.height}px">
      <slot name="table"><ChartDataTable /></slot>
    </div>
  {/if}
  {#if summaryText}
    <p id={summaryId} class:bx--visually-hidden={true}>{summaryText}</p>
  {/if}
  <!-- The slider speaks for itself: its text is its value. -->
  <div class:bx--visually-hidden={true} aria-live="polite">
    {sliding ? "" : announcement}
  </div>
  <slot name="legend" />
</figure>
