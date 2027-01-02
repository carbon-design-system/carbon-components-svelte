<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ key: string; ids: string[]; size: number; share: number; rows: T[] } | null} hover Fires when the pointer or the focus moves to another combination, and with `null` when it leaves.
   * @event {{ key: string; ids: string[]; size: number; share: number; rows: T[]; originalEvent: Event }} select Fires when a combination is activated by click, Enter or Space. Requires `selectable`.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one for each thing that is in sets.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the sets in the order of their columns.
   * @type {ReadonlyArray<{ id: string | number; label?: string }>}
   */
  export let sets = [];

  /**
   * Specify how to read the ids of the sets a row is in: a property name or a
   * function. A row without any is left out.
   * @type {(keyof T & string) | ((row: T, index: number) => ReadonlyArray<string | number> | null | undefined)}
   */
  export let membership;

  /**
   * Specify the order of the combinations: the largest first, or those of the
   * fewest sets.
   * @type {"size" | "degree"}
   */
  export let sort = "size";

  /** Specify how many combinations to list. The others are one row at the end. */
  export let top = 12;

  /**
   * Specify the label of the row of the others.
   * @type {(count: number) => string}
   */
  export let otherLabel = (count) =>
    `${count} ${count === 1 ? "other" : "others"}`;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify what is written at the end of each row. `"percent"` writes the
   * share of all rows that are in a set.
   * @type {"value" | "percent"}
   */
  export let valueType = "value";

  /**
   * Specify how sizes are written: `Intl.NumberFormat` options or a function.
   * Numbers are exact by default.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the color of the dots and the bars.
   * @type {import("../utils/tokens.js").VizColor | undefined}
   */
  export let color = undefined;

  /** Set to `false` to hide the size of each set under its name */
  export let totals = true;

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make combinations selectable */
  export let selectable = false;

  /**
   * Specify the selected combination: the ids of its sets, joined with `+` in
   * the order of `sets`.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Set to `true` to show a toolbar with a data table view and a download,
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
   * @type {{ combination?: string; size?: string }}
   */
  export let headerLabels = {};

  /**
   * Override the words for the table and for assistive technology: whether a
   * combination has a set, and the name of one with a single set.
   * @type {{ yes?: string; no?: string; only?: (set: string) => string }}
   */
  export let translations = {};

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
  import { overflowTitle } from "../../utils/overflow-title.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { SINGLE_COLOR } from "../utils/page-colors.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { vizColor } from "../utils/tokens.js";
  import { uprightNames } from "./upright-names.js";
  import { combineSets } from "./upset.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  let focusedIndex = -1;
  /** Whether the names of the sets have no room side by side. */
  let isUpright = false;

  $: effectiveLocale = locale ?? $localeContext.locale;
  // Depends on the data and the options only, so hover never counts again.
  $: plot = combineSets(data, {
    sets,
    membership: toAccessor(membership),
    sort,
    top,
  });
  $: names = sets.map(({ id, label }) => label ?? String(id));
  $: words = {
    yes: "Yes",
    no: "No",
    only: (/** @type {string} */ set) => `${set} only`,
    ...translations,
  };
  $: list = new Intl.ListFormat(effectiveLocale, { type: "conjunction" });
  $: nameOf = (/** @type {(typeof plot.entries)[number]} */ { members }) =>
    members.length === 1
      ? words.only(names[members[0]])
      : list.format(members.map((place) => names[place]));
  $: headers = { combination: "Combination", size: "Size", ...headerLabels };
  $: writeSize = resolveFormat(format ?? {}, effectiveLocale);
  $: write = (/** @type {{ size: number; share: number }} */ entry) =>
    valueType === "percent"
      ? formatPartialShare(entry.share, { locale: effectiveLocale, digits: 0 })
      : writeSize(entry.size);
  $: tabStopIndex =
    focusedIndex >= 0 && focusedIndex < plot.entries.length
      ? focusedIndex
      : Math.max(
          0,
          plot.entries.findIndex(({ key }) => key === selected),
        );

  /** @param {boolean} isCut */
  function setUpright(isCut) {
    isUpright = isCut;
  }

  /** @param {(typeof plot.entries)[number]} entry */
  function detail({ key, ids, size: count, share, rows }) {
    return { key, ids, size: count, share, rows };
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const entry = plot.entries[index];
    focusedIndex = index;
    selected = selected === entry.key ? null : entry.key;
    dispatch("select", { ...detail(entry), originalEvent });
  }

  $: columns = [headers.combination, ...names, headers.size];
  $: writeTable = () => ({
    columns,
    textColumns: 1 + names.length,
    rows: plot.entries.map((entry) => ({
      key: entry.key,
      name: nameOf(entry),
      cells: [
        ...names.map((_, place) =>
          entry.members.includes(place) ? words.yes : words.no,
        ),
        write(entry),
      ],
    })),
  });

  function readRows() {
    return {
      columns,
      rows: plot.entries.map((entry) => [
        nameOf(entry),
        ...names.map((_, place) => (entry.members.includes(place) ? 1 : 0)),
        entry.size,
      ]),
    };
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  drawn={false}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={plot.entries.length === 0}
  table={writeTable}
  read={readRows}
  {...$$restProps}
>
  <div
    class:bx--viz-upset-room={true}
    style:--bx-viz-sets={sets.length}
    use:uprightNames={{ names, set: setUpright }}
  >
    <table
      class:bx--viz-upset={true}
      class:bx--viz-upset--sm={size === "sm"}
      class:bx--viz-upset--lg={size === "lg"}
      class:bx--viz-upset--selectable={selectable}
      class:bx--viz-upset--upright={isUpright}
      aria-label={title || $$restProps["aria-label"]}
      style:--bx-viz-color={vizColor(color) ?? SINGLE_COLOR}
      use:rovingButtons={{
        enabled: selectable,
        selector: ".bx--viz-upset__button",
        orientation: "vertical",
        getActiveIndex: () => tabStopIndex,
        onMove: (index) => (focusedIndex = index),
      }}
    >
      <thead>
        <tr>
          <th scope="col" class:bx--viz-upset__name={true}>
            <span class:bx--visually-hidden={true}>{headers.combination}</span>
          </th>
          {#each sets as { id }, i (id)}
            <th scope="col" class:bx--viz-upset__set={true}>
              <span
                class:bx--viz-upset__set-name={true}
                dir="auto"
                use:overflowTitle={isUpright ? { title: names[i] } : {}}
                >{names[i]}</span
              >
              {#if totals}
                <span class:bx--viz-upset__set-size={true}
                  ><bdi>{writeSize(plot.totals[i])}</bdi></span
                >
              {/if}
            </th>
          {/each}
          <th scope="col" colspan="2" class:bx--viz-upset__size={true}
            >{headers.size}</th
          >
        </tr>
      </thead>
      <tbody>
        {#each plot.entries as entry, i (entry.key)}
          <!-- The row click is a pointer convenience. The button is the accessible path. -->
          <tr
            class:bx--viz-upset__row={true}
            class:bx--viz-upset__row--selectable={selectable}
            class:bx--viz-upset__row--selected={selectable &&
              entry.key === selected}
            on:mouseenter={() => dispatch("hover", detail(entry))}
            on:mouseleave={() => dispatch("hover", null)}
            on:click={selectable ? (event) => select(i, event) : undefined}
          >
            <th scope="row" class:bx--viz-upset__name={true}>
              {#if selectable}
                <button
                  type="button"
                  class:bx--viz-upset__button={true}
                  class:bx--visually-hidden={true}
                  aria-pressed={entry.key === selected}
                  tabindex={i === tabStopIndex ? 0 : -1}
                  on:click|stopPropagation={(event) => select(i, event)}
                  on:focus={() => {
                    focusedIndex = i;
                    dispatch("hover", detail(entry));
                  }}
                  on:blur={() => dispatch("hover", null)}
                >
                  {nameOf(entry)}
                </button>
              {:else}
                <span class:bx--visually-hidden={true}>{nameOf(entry)}</span>
              {/if}
            </th>
            {#each sets as { id }, place (id)}
              {@const isIn = entry.members.includes(place)}
              <td
                class:bx--viz-upset__cell={true}
                class:bx--viz-upset__cell--before={place > entry.members[0] &&
                  place <= entry.members[entry.members.length - 1]}
                class:bx--viz-upset__cell--after={place >= entry.members[0] &&
                  place < entry.members[entry.members.length - 1]}
              >
                <span
                  class:bx--viz-upset__dot={true}
                  class:bx--viz-upset__dot--in={isIn}
                ></span>
                <span class:bx--visually-hidden={true}
                  >{isIn ? words.yes : words.no}</span
                >
              </td>
            {/each}
            <td class:bx--viz-upset__size={true} aria-hidden="true">
              <div
                class:bx--viz-upset__bar={true}
                style:inline-size="{entry.pct}%"
              ></div>
            </td>
            <td class:bx--viz-upset__value={true}><bdi>{write(entry)}</bdi></td>
          </tr>
        {/each}
        {#if plot.others}
          <tr class:bx--viz-upset__row={true}>
            <th
              scope="row"
              colspan={sets.length + 1}
              class:bx--viz-upset__others={true}
              ><bdi>{otherLabel(plot.others.count)}</bdi></th
            >
            <!-- No bar: a sum of many combinations can't be compared with one. -->
            <td class:bx--viz-upset__size={true} aria-hidden="true"></td>
            <td class:bx--viz-upset__value={true}
              ><bdi>{write(plot.others)}</bdi></td
            >
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
