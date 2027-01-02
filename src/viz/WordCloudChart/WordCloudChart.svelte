<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ text: string; value: number; group: string; rows: T[] } | null} hover Fires when the pointer or a key moves to another word, and with `null` when it leaves.
   * @event {{ text: string; value: number; group: string; rows: T[]; originalEvent: Event }} select Fires when a word is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows. Rows of the same word are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the word from a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let word;

  /**
   * Specify how to read the value from a row: a property name or a function.
   * The area of a word goes with it.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify how to read the group of a row. Words of a group share a color. A
   * word has the group of its first row.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify the height in pixels. The width follows the container. */
  export let height = 320;

  /** Specify the font size of the smallest word, in pixels */
  export let minSize = 12;

  /**
   * Specify the font size of the largest word, in pixels. When a word has no
   * room, all words are drawn smaller, down to half of it.
   */
  export let maxSize = 56;

  /** Specify the most words to draw. The largest are kept. */
  export let maxWords = 100;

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
   * Specify a fixed color per group.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `false` to hide the legend, which shows and hides the groups */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /**
   * Specify the hidden groups. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Specify the text below the chart when some words have no room, or are past
   * `maxWords`. The data table has them.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let leftOutLabel = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "word" : "words"} not shown`;

  /** Set to `true` to make words selectable */
  export let selectable = false;

  /**
   * Specify the selected word.
   * @type {string | null}
   */
  export let selected = null;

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
   * @type {{ word?: string; group?: string; value?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("./describe-words.js").CloudWords>}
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

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { CLOUD_WORDS, describeWords } from "./describe-words.js";
  import { layoutWords, sumWords, wordAt } from "./word-cloud.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** The font size of an estimated width, and of a measured one. */
  const LABEL = 12;
  const MEASURED = 100;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  let active = -1;
  /** How wide a text is for each pixel of its font size. */
  let widthOf = (/** @type {string} */ text) => labelWidth(text) / LABEL;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: groupOf = group === undefined ? undefined : toAccessor(group);
  $: keys = groupOf ? listGroups(data, groupOf) : [];
  $: groupColors = new Map(
    [...colorGroups(keys, palette, { ...$pageColors, ...colors })].map(
      ([key, color]) => [
        key,
        // The colors of marks are too light or too dark for small text.
        `color-mix(in oklab, ${color} var(--bx-viz-text-share), var(--cds-text-primary))`,
      ],
    ),
  );
  $: hiddenKeys = new Set(hidden.map(String));
  $: words = sumWords(groupOf ? dropGroups(data, groupOf, hiddenKeys) : data, {
    word: toAccessor(word),
    value: toAccessor(value),
    group: groupOf,
  });
  $: width = measured || 640;
  $: plotHeight = room || height;
  // Depends on the data and the size only, so hover never lays it out again.
  $: placed = layoutWords(words.slice(0, Math.max(0, maxWords)), {
    width,
    height: plotHeight,
    minSize,
    maxSize: maxSize * Math.max(1, plotHeight / height),
    widthOf,
  });
  $: missing = words.length - placed.length;
  $: leftOut = missing > 0 ? leftOutLabel(missing, effectiveLocale) : "";
  // A word can go while the pointer is on it.
  $: if (active >= placed.length) active = -1;
  $: write = resolveFormat(format, effectiveLocale);
  $: said = { ...CLOUD_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeWords(words, leftOut, write, said, effectiveLocale);
  $: wordOf = (/** @type {number} */ index) => words[placed[index].index];
  $: stops = placed.map((_, i) => {
    const { text, value: amount, group: key } = wordOf(i);
    return [
      `${text}: ${write(amount)}`,
      ...(key ? [key] : []),
      ...(selectable && text === selected ? [said.selected] : []),
    ].join(", ");
  });
  $: columns = [
    headerLabels.word ?? "Word",
    ...(groupOf ? [headerLabels.group ?? "Group"] : []),
    headerLabels.value ?? "Value",
  ];

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index < 0 ? null : { ...wordOf(index) });
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onMousemove(event) {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    setActive(wordAt(placed, event.clientX - left, event.clientY - top));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const entry = wordOf(index);
    selected = selected === entry.text ? null : entry.text;
    dispatch("select", { ...entry, originalEvent });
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

  $: tipOf = (/** @type {number} */ index) => {
    const { x, y, halfHeight } = placed[index];
    const { text, value: amount, group: key } = wordOf(index);
    /** @type {[number, number]} */
    const ends = [y - halfHeight, y + halfHeight];
    return {
      x: x / width,
      y: ends,
      title: key ? text : "",
      rows: [
        {
          label: key || text,
          value: write(amount),
          color: groupColors.get(key),
        },
      ],
    };
  };
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={words.length === 0}
  {width}
  height={plotHeight}
  {stops}
  {active}
  size={described.size}
  summary={summary ? described.summary : ""}
  tip={active >= 0 ? tipOf(active) : null}
  groups={legend && keys.length > 1
    ? keys.map((key) => ({
        key,
        label: key,
        color: groupColors.get(key) ?? "",
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    textColumns: groupOf ? 2 : 1,
    rows: words.map(({ text, value: amount, group: key }) => ({
      key: text,
      name: text,
      cells: [...(groupOf ? [key] : []), write(amount)],
    })),
  })}
  read={() => ({
    columns,
    rows: words.map(({ text, value: amount, group: key }) => [
      text,
      ...(groupOf ? [key] : []),
      amount,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:step={({ detail: { index } }) => setActive(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <text
    class:bx--viz-cloud__word={true}
    font-size={MEASURED}
    use:measureLabels={(measure) =>
      (widthOf = (text) => measure(text) / MEASURED)}
  />
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-cloud--active={active >= 0}
    class:bx--viz-cloud--selectable={selectable}
    on:mousemove={onMousemove}
    on:mouseleave={() => setActive(-1)}
    on:click={(event) => select(active, event)}
  >
    <rect class:bx--viz-cloud__area={true} {width} height={plotHeight} />
    {#each placed as { index, x, y, size, halfWidth, halfHeight }, i (words[index].text)}
      {@const { text, group: key } = words[index]}
      <g
        class:bx--viz-cloud__part={true}
        class:bx--viz-cloud__part--active={i === active}
        style:--bx-viz-color={groupColors.get(key)}
      >
        <text
          class:bx--viz-cloud__word={true}
          class:bx--viz-cloud__word--selected={selectable && text === selected}
          {x}
          {y}
          dy="0.35em"
          font-size={size}
          text-anchor="middle">{text}</text
        >
        {#if key}
          <!-- In high contrast, where all words have one color. -->
          <rect
            class:bx--viz-cloud__line={true}
            x={x - halfWidth + 2}
            y={y + halfHeight - 2}
            width={2 * halfWidth - 4}
            height="2"
          />
        {/if}
      </g>
    {/each}
  </g>
  <svelte:fragment slot="below">
    {#if leftOut}
      <p class:bx--viz-chart__note={true} aria-hidden="true">
        <bdi>{leftOut}</bdi>
      </p>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
