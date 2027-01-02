<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("./treemap-geometry.js").TreemapItem<T> | null} hover Fires when the pointer or a key moves to another block, and with `null` when it leaves.
   * @event {import("./treemap-geometry.js").TreemapItem<T> & { originalEvent: Event }} select Fires when a block is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows. Rows with the same label and group are summed. A value
   * of zero or less has no area, so it is left out.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the value from a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify how to read the name of a block from a row.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let label;

  /**
   * Specify how to read the group of a row. Blocks of a group sit together
   * and share its color.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the group to show alone, in its own color. Set it from the
   * `select` event to go into a group.
   * @type {string | null}
   */
  export let root = null;

  /** Specify the name of the whole, which leads back out of a group */
  export let upLabel = "All";

  /** Specify the width of the chart over its height */
  export let aspectRatio = 2;

  /**
   * Specify what a block has below its name.
   * @type {"value" | "percent" | "none"}
   */
  export let valueType = "value";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the groups: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per group, or per label without `group`.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the groups or the blocks that matter, a block as its label or as
   * `"group/label"`. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Set to `false` to hide the legend, which shows and hides the groups */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /**
   * Specify the hidden groups. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /** Set to `true` to make blocks selectable */
  export let selectable = false;

  /**
   * Specify the selected block, as `"group/label"`, or as its label without
   * `group`.
   * @type {string | null}
   */
  export let selected = null;

  /** Set to `true` to move the blocks to their new place when the data changes */
  export let transition = false;

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Override the headers of the table and of the CSV file.
   * @type {{ label?: string; group?: string; value?: string; share?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-parts.js").PartWords>}
   */
  export let summary = true;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import Breadcrumb from "../../Breadcrumb/Breadcrumb.svelte";
  import BreadcrumbItem from "../../Breadcrumb/BreadcrumbItem.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartBlocks from "../Chart/ChartBlocks.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { PART_WORDS } from "../utils/describe-parts.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import {
    CONTEXT_COLOR,
    getPageColors,
    ON_SINGLE_COLOR,
    pinnedColor,
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { onColor } from "../utils/tokens.js";
  import { buildTreemap, markedGroups } from "./treemap-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: width = measured || 640;
  $: height = room || Math.round(width / aspectRatio);
  $: groupOf = group === undefined ? undefined : toAccessor(group);
  $: isInside = root !== null && groupOf !== undefined;
  $: keys = groupOf ? listGroups(data, groupOf) : [];
  $: pinned = { ...$pageColors, ...colors };
  $: groupColors = colorGroups(keys, palette, pinned);
  $: hiddenKeys = new Set(hidden.map(String));
  $: rows = showing(groupOf, isInside ? String(root) : null, hiddenKeys, data);
  // Depends on the data, the options and the size only, so hover never lays
  // the blocks out again.
  $: map = buildTreemap(rows, {
    value: toAccessor(value),
    label: toAccessor(label),
    group: groupOf,
    width,
    height,
  });
  $: wanted = new Set((highlight ?? []).map(String));
  // Hidden groups count too, so hiding one leaves the others gray.
  $: marked = markedGroups(isInside ? rows : data, wanted, {
    label: toAccessor(label),
    group: groupOf,
  });
  $: write = resolveFormat(format, effectiveLocale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale: effectiveLocale, digits: 0 });
  $: blocks = map.blocks.map((block) => {
    const gray = isGray(block, marked, wanted);
    const color = gray
      ? CONTEXT_COLOR
      : block.group === null
        ? groupOf
          ? undefined
          : pinnedColor(pinned, block.label, SINGLE_COLOR)
        : groupColors.get(block.group);
    const text = write(block.value);
    const share = writeShare(block.share);
    return {
      id: block.id,
      name: block.label,
      text: { value: text, percent: share, none: "" }[valueType],
      value: text,
      share,
      path: block.group === null || isInside ? [] : [block.group],
      x: block.x,
      y: block.y,
      width: block.width,
      height: block.height,
      color,
      on:
        color === SINGLE_COLOR
          ? ON_SINGLE_COLOR
          : onColor(gray ? "muted" : color),
    };
  });
  $: words = { ...PART_WORDS, ...(typeof summary === "object" && summary) };
  $: size = words.size(blocks.length, write(map.total), effectiveLocale);
  $: largest = map.blocks.reduce(
    (most, block) => (most && most.value >= block.value ? most : block),
    map.blocks[0],
  );
  $: headers = {
    label: "Name",
    group: "Group",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
  $: columns = [
    headers.label,
    ...(groupOf ? [headers.group] : []),
    headers.value,
    headers.share,
  ];

  /**
   * @param {typeof groupOf} read
   * @param {string | null} only
   * @param {ReadonlySet<string>} gone
   * @param {ReadonlyArray<T>} all
   */
  function showing(read, only, gone, all) {
    if (!read) return all;
    return only === null
      ? dropGroups(all, read, gone)
      : all.filter((row, i) => String(read(row, i)) === only);
  }

  /**
   * @param {{ id: string; label: string; group: string | null }} block
   * @param {ReadonlySet<string>} groups
   * @param {ReadonlySet<string>} names
   */
  function isGray({ id, label: name, group: key }, groups, names) {
    return groups.size > 0 && ![id, name, key ?? ""].some((n) => names.has(n));
  }

  /** @param {number} index */
  function detail(index) {
    const { x: _x, y: _y, width: _w, height: _h, ...item } = map.blocks[index];
    return item;
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const item = detail(index);
    selected = selected === item.id ? null : item.id;
    dispatch("select", { ...item, originalEvent });
  }

  /**
   * @param {string} key
   * @param {boolean} isolate
   */
  function toggle(key, isolate) {
    const next = toggleHidden(keys, hidden, key, isolate);
    hidden = next.hidden;
    for (const change of next.changes) dispatch("legend:toggle", change);
  }

  async function goUp() {
    root = null;
    await tick();
    // The button is gone, so the focus goes to the chart.
    ref?.querySelector("input")?.focus();
  }
</script>

<ChartBlocks
  bind:ref
  bind:view
  {blocks}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={blocks.length === 0}
  {width}
  {height}
  ratio={room ? 0 : aspectRatio}
  stacked
  {selectable}
  {selected}
  selectedLabel={words.selected}
  {transition}
  {size}
  summary={summary && largest
    ? `${size} ${words.largest(largest.label, write(largest.value))}`
    : ""}
  groups={legend && groupOf && !isInside
    ? keys.map((key) => ({
        key,
        label: key,
        color:
          marked.size > 0 && !marked.has(key)
            ? CONTEXT_COLOR
            : (groupColors.get(key) ?? ""),
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    textColumns: groupOf ? 2 : 1,
    rows: blocks.map((block, i) => ({
      key: block.id,
      name: block.name,
      cells: [
        ...(groupOf ? [map.blocks[i].group ?? ""] : []),
        block.value,
        block.share,
      ],
    })),
  })}
  read={() => ({
    columns,
    rows: map.blocks.map((block) => [
      block.label,
      ...(groupOf ? [block.group ?? ""] : []),
      block.value,
      block.share,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : detail(index))}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <svelte:fragment slot="above">
    {#if isInside}
      <Breadcrumb
        class="bx--viz-blocks__up"
        size="sm"
        noTrailingSlash
        labelText={title || undefined}
      >
        <BreadcrumbItem>
          <button type="button" class:bx--link={true} on:click={goUp}
            >{upLabel}</button
          >
        </BreadcrumbItem>
        <BreadcrumbItem isCurrentPage let:props>
          <span {...props}><bdi>{root}</bdi></span>
        </BreadcrumbItem>
      </Breadcrumb>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartBlocks>
