<script>
  /**
   * @template T
   */

  /** @typedef {{ key: string; header: string; align?: "start" | "end"; format?: import("../utils/format-compact.js").NumberFormat }} SpanColumn */

  /**
   * @event {{ span: import("./span-geometry.js").Span<T>; originalEvent: Event }} select Fires when a span is activated by click or keyboard. Requires `selectable`.
   * @event {import("./span-geometry.js").Span<T> | null} hover Fires when the pointer enters a row, or the focus its name, and with `null` when it leaves.
   * @event {{ id: string | number; collapsed: boolean }} toggle Fires when the children of a span are folded away or shown.
   */

  /**
   * @slot {{ span: import("./span-geometry.js").Span<T> }} label
   * @slot {{ span: import("./span-geometry.js").Span<T>; column: SpanColumn; value: any; formattedValue: string }} cell
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the spans, one row each.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read a span's id: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let id;

  /**
   * Specify how to read the id of a span's parent. A span with none is a root.
   * @type {import("../utils/accessor.js").Accessor<T, string | number | null | undefined>}
   */
  export let parent;

  /**
   * Specify how to read when a span starts: a `Date`, a date string, or
   * milliseconds, as a time or from the start of the trace.
   * @type {import("../utils/accessor.js").Accessor<T, import("./span-geometry.js").TimeLike>}
   */
  export let start;

  /**
   * Specify how to read how long a span took, in milliseconds.
   * @type {import("../utils/accessor.js").Accessor<T, number> | undefined}
   */
  export let duration = undefined;

  /**
   * Specify how to read when a span ends. Takes precedence over `duration`.
   * @type {import("../utils/accessor.js").Accessor<T, import("./span-geometry.js").TimeLike> | undefined}
   */
  export let end = undefined;

  /**
   * Specify how to read the stretches of a span, such as a model that thinks
   * and then the tool it calls. The span is a thin line under them.
   * @type {import("../utils/accessor.js").Accessor<T, ReadonlyArray<import("./span-geometry.js").SpanPart> | undefined> | undefined}
   */
  export let parts = undefined;

  /**
   * Specify how to read a span's name. Defaults to its id.
   * @type {import("../utils/accessor.js").Accessor<T, string | number> | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read what colors a span, such as its service. Without
   * one, every span takes the interactive color.
   * @type {import("../utils/accessor.js").Accessor<T, string | number | null | undefined> | undefined}
   */
  export let group = undefined;

  /**
   * Specify how to read whether a span failed. It takes the error color, a
   * hatch, and an icon by its name.
   * @type {import("../utils/accessor.js").Accessor<T, boolean | undefined> | undefined}
   */
  export let failed = undefined;

  /**
   * Specify columns to write beside the time, such as tokens or a status.
   * `key` names the field of the data to read.
   * @type {ReadonlyArray<SpanColumn>}
   */
  export let columns = [];

  /** Specify the title, shown above the rows and used as the table caption */
  export let title = "";

  /**
   * Specify the time range to show. Defaults to the earliest start and the
   * latest end.
   * @type {readonly [import("./span-geometry.js").TimeLike, import("./span-geometry.js").TimeLike] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify moments to mark with a line over all rows, such as now or a
   * deadline. `x` is a time like a span's `start`. One outside the time range
   * is not drawn. `kind` sets the color. A mark without a `label` is not told
   * to screen readers.
   * @type {ReadonlyArray<{ x: import("./span-geometry.js").TimeLike; label?: string; kind?: "error" | "warning" | "success" | "info" }>}
   */
  export let markers = [];

  /**
   * Specify a color per group: a semantic name such as `"warning"`, a
   * categorical index, a viz token name, or any CSS color. Groups not named
   * take the categorical colors in first-seen order.
   * @type {Record<string, import("../utils/tokens.js").VizColor>}
   */
  export let groups = {};

  /**
   * Specify the colors of the groups. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  /**
   * Specify the ids whose children are folded away.
   * @type {ReadonlyArray<string | number>}
   */
  export let collapsed = [];

  /** Set to `false` to draw the critical path like any other span */
  export let criticalPath = true;

  /**
   * Set to `true` to label the axis with times of day and not with offsets
   * from the start. Suits spans whose `start` is a real time.
   */
  export let absolute = false;

  /** Set to `true` to write times of day in UTC */
  export let utc = false;

  /**
   * Specify the size of a row.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `false` to hide the legend */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /** Set to `true` to make spans selectable */
  export let selectable = false;

  /**
   * Specify the selected span, as its id.
   * @type {string | number | null}
   */
  export let selected = null;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `data` */
  export let emptyText = "No data";

  /**
   * Override the headers of the first two columns, and the words that only
   * screen readers read.
   * @type {{ span?: string; time?: string; start?: string; critical?: string; failed?: string; collapse?: string; expand?: string }}
   */
  export let translations = {};

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import BuiltinChevronDown from "../../icons/ChevronDown.svelte";
  import BuiltinErrorFilled from "../../icons/ErrorFilled.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { formatDuration, resolveFormat } from "../utils/format-compact.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { isCovered, placeMarks } from "./mark-layout.js";
  import { buildSpans, toTime } from "./span-geometry.js";

  const localeContext = getLocaleContext();

  /** Start and width of each skeleton bar. */
  const SKELETON = [
    [0, 100],
    [4, 30],
    [36, 48],
    [40, 20],
    [84, 16],
  ];

  const { ChevronDown = BuiltinChevronDown, ErrorFilled = BuiltinErrorFilled } =
    getIconContext();
  const pageColors = getPageColors();
  const dispatch = createEventDispatcher();

  let focused = "";
  let axisWidth = 640;
  let rowsHeight = 0;
  /**
   * The width of each label of a mark, once it is drawn.
   * @type {Record<string, number>}
   */
  let labelWidths = {};

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: tree = buildSpans(data, {
    id: toAccessor(id),
    parent: toAccessor(parent),
    start: toAccessor(start),
    duration: duration && toAccessor(duration),
    end: end && toAccessor(end),
    parts: parts && toAccessor(parts),
    label: label && toAccessor(label),
    group: group && toAccessor(group),
    failed: failed && toAccessor(failed),
    collapsed,
    domain,
    groups: { ...$pageColors, ...groups },
    palette,
    locale: effectiveLocale,
    utc,
    absolute,
  });
  $: words = {
    span: "Span",
    time: "Time",
    start: "starts at",
    critical: "on the critical path",
    failed: "Failed",
    collapse: "Collapse",
    expand: "Expand",
    ...translations,
  };
  $: ready = !loading && !error && data.length > 0;
  $: columnCount = 2 + columns.length;
  $: timeOfDay = getDateTimeFormatter(effectiveLocale, {
    timeStyle: "medium",
    timeZone: utc ? "UTC" : undefined,
  });
  $: writeDuration = (/** @type {number} */ ms) =>
    formatDuration(ms, { locale: effectiveLocale });
  $: describeBar = (/** @type {import("./span-geometry.js").SpanBar} */ bar) =>
    [bar.group, writeDuration(bar.duration), bar.failed && words.failed]
      .filter(Boolean)
      .join(" ");
  $: describe = (/** @type {import("./span-geometry.js").SpanRow<T>} */ row) =>
    [
      row.span.group,
      writeDuration(row.span.duration),
      `${words.start} ${
        absolute
          ? timeOfDay.format(row.span.from)
          : writeDuration(row.span.offset)
      }`,
      criticalPath && row.span.critical && words.critical,
      ...(row.parted ? row.bars.map(describeBar) : []),
    ]
      .filter(Boolean)
      .join(", ");
  $: writeCell = (
    /** @type {SpanColumn} */ column,
    /** @type {any} */ value,
  ) => {
    if (typeof value !== "number") return String(value ?? "");
    return resolveFormat(column.format ?? {}, effectiveLocale)(value);
  };
  $: marks = placeMarks(
    readMarks(markers, tree.domain, axisWidth, labelWidths),
    axisWidth,
  );
  $: markRows = Math.max(0, ...marks.map(({ row }) => row));
  $: named = marks.filter((mark) => mark.label);
  // Every button of the first column is in one tab stop.
  $: stops = tree.rows.flatMap((row) => [
    ...(row.branch ? [`toggle ${row.key}`] : []),
    ...(selectable ? [`select ${row.key}`] : []),
  ]);
  $: tabStop =
    [focused, `select ${selected}`].find((stop) => stops.includes(stop)) ??
    stops[0];

  /**
   * @param {typeof markers} given
   * @param {[number, number]} domain
   * @param {number} width
   * @param {Record<string, number>} widths
   */
  function readMarks(given, [from, to], width, widths) {
    return given
      .map(({ x, label: text = "", kind }) => {
        const pct = ((toTime(x) - from) / Math.max(to - from, 1)) * 100;
        return {
          label: text,
          kind,
          pct,
          x: (pct / 100) * width,
          width: text ? (widths[text] ?? labelWidth(text)) : 0,
        };
      })
      .filter(({ pct }) => pct >= 0 && pct <= 100)
      .sort((a, b) => a.x - b.x);
  }

  /**
   * @param {{ pct: number; label: string }} tick
   * @param {number} index
   * @param {number} width
   */
  function tickExtent({ pct, label: text }, index, width) {
    const own = labelWidth(text);
    const from = (pct / 100) * width - (index === 0 ? 0 : own / 2);
    return { from, to: from + own };
  }

  /**
   * @param {HTMLElement} node
   * @param {(width: number, height: number) => void} onSize
   */
  function measure(node, onSize) {
    let report = onSize;
    return {
      update(/** @type {typeof onSize} */ next) {
        report = next;
      },
      destroy: observeResize(node, (width, height) => report(width, height)),
    };
  }

  /**
   * A new text can have the size of the old one, as the minutes of a clock do,
   * so a change of the text is measured too.
   *
   * @param {HTMLElement} node
   * @param {string} label
   */
  function measureLabel(node, label) {
    let text = label;
    /** @param {number} width */
    const keep = (width) => {
      if (labelWidths[text] === width) return;
      const drawn = Object.entries(labelWidths).filter(([key]) =>
        named.some((mark) => mark.label === key),
      );
      labelWidths = { ...Object.fromEntries(drawn), [text]: width };
    };
    return {
      update(/** @type {string} */ next) {
        text = next;
        keep(node.offsetWidth);
      },
      destroy: observeResize(node, keep),
    };
  }

  /** @param {number} index */
  function moveTo(index) {
    focused = stops[index];
  }

  /**
   * @param {import("./span-geometry.js").SpanRow<T>} row
   * @param {Event} originalEvent
   */
  function select({ key, span }, originalEvent) {
    selected = span.id;
    focused = `select ${key}`;
    dispatch("select", { span, originalEvent });
  }

  /** @param {import("./span-geometry.js").SpanRow<T>} row */
  function toggle(row) {
    collapsed = row.collapsed
      ? collapsed.filter((entry) => String(entry) !== row.key)
      : [...collapsed, row.span.id];
    focused = `toggle ${row.key}`;
    dispatch("toggle", { id: row.span.id, collapsed: !row.collapsed });
  }
</script>

<figure
  bind:this={ref}
  class:bx--viz-spans={true}
  class:bx--viz-spans--sm={size === "sm"}
  class:bx--viz-spans--lg={size === "lg"}
  class:bx--viz-spans--tree={ready && tree.rows.some((row) => row.branch)}
  class:bx--viz-spans--selectable={selectable}
  class:bx--viz-spans--marked={marks.length > 0}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if ready && named.length > 0}
    <ul class:bx--visually-hidden={true}>
      <!-- eslint-disable svelte/no-index-key -- a mark has no id -->
      {#each named as mark, i (i)}
        <!-- eslint-enable svelte/no-index-key -->
        <li>{mark.label}</li>
      {/each}
    </ul>
  {/if}
  <div class:bx--viz-spans__scroll={true}>
    <table
      class:bx--viz-spans__table={true}
      use:rovingButtons={{
        enabled: stops.length > 0,
        selector: ".bx--viz-spans__toggle, .bx--viz-spans__button",
        orientation: "grid",
        getActiveIndex: () => stops.indexOf(tabStop),
        onMove: moveTo,
      }}
    >
      {#if title}
        <caption class:bx--viz-chart__title={true}>{title}</caption>
      {/if}
      <thead class:bx--visually-hidden={columns.length === 0}>
        <tr>
          <th scope="col" class:bx--viz-spans__head={true}>{words.span}</th>
          <th scope="col" class:bx--viz-spans__head={true}>{words.time}</th>
          {#each columns as column (column.key)}
            <th
              scope="col"
              class:bx--viz-spans__head={true}
              class:bx--viz-spans__cell={true}
              class:bx--viz-spans__cell--end={column.align === "end"}
            >
              {column.header}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody
        use:measure={(_, height) => {
          rowsHeight = height;
        }}
      >
        {#if loading}
          <!-- eslint-disable svelte/no-index-key -- skeleton rows are placeholders -->
          {#each SKELETON as [from, width], i (i)}
            <!-- eslint-enable svelte/no-index-key -->
            <tr aria-hidden="true">
              <td class:bx--viz-spans__label={true}>
                <SkeletonText noMargin width="96px" />
              </td>
              <td class:bx--viz-spans__time={true} colspan={columnCount - 1}>
                <div class:bx--viz-spans__track={true}>
                  <div
                    class:bx--viz-spans__skeleton={true}
                    class:bx--skeleton__placeholder={true}
                    style:--bx-viz-start={from}
                    style:--bx-viz-pct={width}
                  ></div>
                </div>
              </td>
            </tr>
          {/each}
        {:else if error}
          <tr>
            <td colspan={columnCount}>
              <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
                <slot name="error">{errorText}</slot>
              </div>
            </td>
          </tr>
        {:else if data.length === 0}
          <tr>
            <td colspan={columnCount}>
              <div class:bx--viz-state={true}>
                <slot name="empty">{emptyText}</slot>
              </div>
            </td>
          </tr>
        {:else}
          {#each tree.rows as row (row.key)}
            <!-- The row click is a pointer convenience. The button is the accessible path. -->
            <tr
              class:bx--viz-spans__row={true}
              class:bx--viz-spans__row--critical={criticalPath &&
                row.span.critical}
              class:bx--viz-spans__row--selected={selectable &&
                selected !== null &&
                row.key === String(selected)}
              style:--bx-viz-depth={row.span.depth}
              on:click={selectable ? (event) => select(row, event) : undefined}
              on:mouseenter={() => dispatch("hover", row.span)}
              on:mouseleave={() => dispatch("hover", null)}
            >
              <th scope="row" class:bx--viz-spans__label={true}>
                <div
                  class:bx--viz-spans__name={true}
                  class:bx--viz-spans__name--leaf={!row.branch}
                >
                  {#if row.branch}
                    <button
                      type="button"
                      class:bx--viz-spans__toggle={true}
                      aria-expanded={!row.collapsed}
                      aria-label="{row.collapsed
                        ? words.expand
                        : words.collapse} {row.span.label}"
                      tabindex={tabStop === `toggle ${row.key}` ? 0 : -1}
                      on:click|stopPropagation={() => toggle(row)}
                      on:focus={() => {
                        focused = `toggle ${row.key}`;
                      }}
                    >
                      <ChevronDown />
                    </button>
                  {/if}
                  {#if selectable}
                    <button
                      type="button"
                      class:bx--viz-spans__button={true}
                      aria-pressed={selected !== null &&
                        row.key === String(selected)}
                      tabindex={tabStop === `select ${row.key}` ? 0 : -1}
                      on:click|stopPropagation={(event) => select(row, event)}
                      on:focus={() => {
                        focused = `select ${row.key}`;
                        dispatch("hover", row.span);
                      }}
                      on:blur={() => dispatch("hover", null)}
                    >
                      <slot name="label" span={row.span}>
                        <span class:bx--viz-spans__text={true} use:overflowTitle
                          >{row.span.label}</span
                        >
                      </slot>
                    </button>
                  {:else}
                    <slot name="label" span={row.span}>
                      <span class:bx--viz-spans__text={true} use:overflowTitle
                        >{row.span.label}</span
                      >
                    </slot>
                  {/if}
                  {#if row.span.failed}
                    <ErrorFilled class="bx--viz-spans__failed" />
                    <span class:bx--visually-hidden={true}>{words.failed}</span>
                  {/if}
                </div>
              </th>
              <td class:bx--viz-spans__time={true}>
                <span class:bx--visually-hidden={true}>{describe(row)}</span>
                <div class:bx--viz-spans__track={true} aria-hidden="true">
                  {#if row.extent}
                    {#if row.parted}
                      <div
                        class:bx--viz-spans__line={true}
                        style:--bx-viz-start={row.extent.startPct}
                        style:--bx-viz-pct={row.extent.widthPct}
                      ></div>
                    {/if}
                    <!-- eslint-disable svelte/no-index-key -- a part has no id -->
                    {#each row.bars as bar, i (i)}
                      <!-- eslint-enable svelte/no-index-key -->
                      <div
                        class:bx--viz-spans__bar={true}
                        class:bx--viz-spans__bar--failed={bar.failed}
                        title={describeBar(bar)}
                        style:--bx-viz-color={bar.color}
                        style:--bx-viz-start={bar.startPct}
                        style:--bx-viz-pct={bar.widthPct}
                      ></div>
                    {/each}
                    <span
                      class:bx--viz-spans__duration={true}
                      style:--bx-viz-start={row.extent.startPct +
                        row.extent.widthPct}
                    >
                      <bdi>{writeDuration(row.span.duration)}</bdi>
                    </span>
                  {/if}
                </div>
              </td>
              {#each columns as column (column.key)}
                {@const value = /** @type {any} */ (row.span.datum)[column.key]}
                {@const formattedValue = writeCell(column, value)}
                <td
                  class:bx--viz-spans__cell={true}
                  class:bx--viz-spans__cell--end={column.align === "end"}
                >
                  <slot
                    name="cell"
                    span={row.span}
                    {column}
                    {value}
                    {formattedValue}><bdi>{formattedValue}</bdi></slot
                  >
                </td>
              {/each}
            </tr>
          {/each}
        {/if}
      </tbody>
      {#if ready}
        <tfoot aria-hidden="true">
          <tr>
            <td></td>
            <td class:bx--viz-spans__time={true}>
              <div
                class:bx--viz-spans__axis={true}
                style:--bx-viz-mark-rows={markRows || undefined}
                use:measure={(width) => {
                  axisWidth = width;
                }}
              >
                {#each tree.ticks as tick, i (tick.value)}
                  <span
                    class:bx--viz-spans__tick={true}
                    class:bx--viz-spans__tick--covered={isCovered(
                      tickExtent(tick, i, axisWidth),
                      marks,
                    )}
                    style:--bx-viz-start={tick.pct}
                    ><bdi>{tick.label}</bdi></span
                  >
                {/each}
                <!-- eslint-disable svelte/no-index-key -- a mark has no id -->
                {#each marks as mark, i (i)}
                  <!-- eslint-enable svelte/no-index-key -->
                  <div
                    class:bx--viz-spans__mark={true}
                    class:bx--viz-spans__mark--before={mark.before}
                    class:bx--viz-spans__mark--error={mark.kind === "error"}
                    class:bx--viz-spans__mark--warning={mark.kind === "warning"}
                    class:bx--viz-spans__mark--success={mark.kind === "success"}
                    class:bx--viz-spans__mark--info={mark.kind === "info"}
                    style:--bx-viz-start={mark.pct}
                    style:--bx-viz-mark-row={mark.row || undefined}
                    style:--bx-viz-rows-size="{rowsHeight}px"
                  >
                    {#if mark.label}
                      <bdi
                        class:bx--viz-spans__mark-label={true}
                        use:measureLabel={mark.label}>{mark.label}</bdi
                      >
                    {/if}
                  </div>
                {/each}
              </div>
            </td>
            {#if columns.length > 0}
              <td colspan={columns.length}></td>
            {/if}
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
  {#if legend && ready && tree.groups.length > 1}
    <ul class:bx--viz-spans__legend={true} aria-label={legendLabel}>
      {#each tree.groups as entry (entry.key)}
        <li class:bx--viz-spans__key={true} style:--bx-viz-color={entry.color}>
          <span class:bx--viz-spans__swatch={true}></span>
          {entry.key}
        </li>
      {/each}
    </ul>
  {/if}
</figure>
