<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ id: string; label: string; state: string; group: string; datum: T; index: number } | null} hover Fires when the pointer or the focus enters a cell, and with `null` when it leaves.
   * @event {{ id: string; label: string; state: string; group: string; datum: T; index: number; originalEvent: Event }} select Fires when a cell is activated by click, Enter, or Space. Requires `selectable`.
   */

  /** @restProps {figure} */

  /**
   * Specify what the grid shows, one entry for each cell.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the id of a cell: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the state of a cell.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let state;

  /**
   * Specify how to read the name of a cell. Defaults to its id.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read what a cell belongs to, such as its site. Each group
   * starts a line, with its name.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let group = undefined;

  /**
   * Specify the color of each state, in the order of the legend. `"success"`,
   * `"warning"`, `"error"`, `"info"` and `"neutral"` also give a cell its
   * shape. A state without a color takes one of `palette`.
   * @type {Record<string, import("../utils/tokens.js").VizColor>}
   */
  export let states = {};

  /**
   * Specify the colors of states that `states` leaves out: `"distinct"`, or
   * one of Carbon's categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /** Specify the title, shown above the grid and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the time of the states */
  export let subtitle = "";

  /**
   * Specify the size of a cell: 10, 16, or 24 pixels.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the room for the names of the groups, in pixels. Defaults to the
   * longest name, and to 40% of the width at most. In a grid below 480 pixels,
   * the names are above their cells.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /**
   * Override the headers of the table and of the CSV file.
   * @type {{ id?: string; label?: string; group?: string; state?: string }}
   */
  export let headerLabels = {};

  /** Set to `false` to hide the legend, which counts the cells of each state */
  export let legend = true;

  /** Set to `true` to make cells selectable */
  export let selectable = false;

  /**
   * Specify the id of the selected cell.
   * @type {string | number | null}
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

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /** Specify the name of what has no state, for the legend and the tooltip */
  export let noValueText = "No data";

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
  import { labelWidth as textWidth } from "../Chart/label-layout.js";
  import { groupBy, toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getPageColors, pinnedColor } from "../utils/page-colors.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { stateShape } from "../utils/state-shape.js";
  import { categoricalColors } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  let measured = 0;
  let focusedId = "";

  /**
   * The cell under the pointer or the keys, and where it is in the plot.
   * @type {{ id: string; x: number; y: [number, number] } | null}
   */
  let at = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: cells = data.map((datum, index) => {
    const own = String(toAccessor(id)(datum, index));
    return {
      id: own,
      label:
        label === undefined
          ? own
          : String(toAccessor(label)(datum, index) ?? own),
      // "" where there is none.
      state: String(toAccessor(state)(datum, index) ?? ""),
      group:
        group === undefined
          ? ""
          : String(toAccessor(group)(datum, index) ?? ""),
      datum,
      index,
    };
  });
  $: groups = [...groupBy(cells, (cell) => cell.group)];
  // In the order they are drawn in, which the arrow keys follow.
  $: drawn = groups.flatMap(([, own]) => own);
  $: tabStop =
    [focusedId, String(selected)]
      .map((key) => drawn.findIndex((cell) => cell.id === key))
      .find((index) => index >= 0) ?? 0;
  $: byState = groupBy(cells, (cell) => cell.state);
  $: named = [...new Set([...Object.keys(states), ...byState.keys()])].filter(
    Boolean,
  );
  $: kinds = byState.has("") ? [...named, ""] : named;
  $: pinned = { ...$pageColors, ...states };
  $: palettes = categoricalColors(named.length, palette);
  $: looks = Object.fromEntries(
    kinds.map((key, i) => {
      const shape = key ? stateShape(pinned[key]) : "none";
      return [
        key,
        {
          color: key
            ? /** @type {string} */ (pinnedColor(pinned, key, palettes[i]))
            : "",
          shape: /** @type {typeof shape} */ (
            shape === "thin" ? "small" : shape
          ),
        },
      ];
    }),
  );
  $: writeCount = resolveFormat({}, effectiveLocale);
  $: ready = !loading && !error && cells.length > 0;
  $: side =
    labelWidth ??
    Math.min(
      (measured || 640) * 0.4,
      Math.max(...groups.map(([key]) => textWidth(key))),
    );
  $: headers = {
    id: "ID",
    label: "Name",
    group: "Group",
    state: "State",
    ...headerLabels,
  };
  $: columns = [
    headers.id,
    ...(label === undefined ? [] : [headers.label]),
    ...(group === undefined ? [] : [headers.group]),
    headers.state,
  ];
  $: writeTable = () => ({
    columns,
    textColumns: columns.length,
    rows: cells.map((cell) => ({
      key: cell.id,
      name: cell.id,
      cells: [
        ...(label === undefined ? [] : [cell.label]),
        ...(group === undefined ? [] : [cell.group]),
        cell.state || noValueText,
      ],
    })),
  });
  $: readRows = () => ({
    columns,
    rows: cells.map((cell) => [
      cell.id,
      ...(label === undefined ? [] : [cell.label]),
      ...(group === undefined ? [] : [cell.group]),
      cell.state,
    ]),
  });
  $: tip = tipOf(at, cells, looks, noValueText);

  /**
   * @param {typeof at} place
   * @param {typeof cells} all
   * @param {typeof looks} by
   * @param {string} none
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(place, all, by, none) {
    const cell = place && all.find((each) => each.id === place.id);
    if (!cell) return null;
    return {
      x: place.x,
      y: place.y,
      title: cell.label,
      rows: [
        {
          label: cell.state || none,
          value: cell.group,
          color: by[cell.state].color || undefined,
        },
      ],
    };
  }

  /**
   * @param {typeof cells[number]} cell
   * @param {Event & { currentTarget: Element }} event
   */
  function enter(cell, { currentTarget }) {
    const plot = currentTarget.closest(".bx--viz-chart__plot");
    if (!plot) return;
    const box = currentTarget.getBoundingClientRect();
    const around = plot.getBoundingClientRect();
    at = {
      id: cell.id,
      x: (box.left + box.width / 2 - around.left) / (around.width || 1),
      y: [box.top - around.top, box.bottom - around.top],
    };
    dispatch("hover", { ...cell });
  }

  function leave() {
    if (!at) return;
    at = null;
    dispatch("hover", null);
  }

  /**
   * Leaves a dialog around the grid open while the tooltip shows.
   * @param {KeyboardEvent} event
   */
  function onKeydown(event) {
    if (event.key !== "Escape" || !at) return;
    event.stopPropagation();
    leave();
  }

  /**
   * @param {typeof cells[number]} cell
   * @param {Event} originalEvent
   */
  function select(cell, originalEvent) {
    selected = String(selected) === cell.id ? null : cell.id;
    focusedId = cell.id;
    dispatch("select", { ...cell, originalEvent });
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
  empty={cells.length === 0}
  {tip}
  table={writeTable}
  read={readRows}
  legend={legend && ready
    ? kinds.map((key) => ({
        label: key || noValueText,
        ...looks[key],
        count: writeCount(byState.get(key)?.length ?? 0),
      }))
    : []}
  {...$$restProps}
  on:resize={({ detail: { width } }) => (measured = width)}
>
  <div
    class:bx--viz-status-grid={true}
    class:bx--viz-status-grid--sm={size === "sm"}
    class:bx--viz-status-grid--lg={size === "lg"}
    style:--bx-viz-side={group === undefined ? undefined : `${side}px`}
    use:rovingButtons={{
      enabled: selectable,
      selector: ".bx--viz-status-grid__button",
      orientation: "grid",
      getActiveIndex: () => tabStop,
      onMove: (index) => {
        focusedId = drawn[index].id;
      },
    }}
  >
    {#each groups as [key, own] (key)}
      <div class:bx--viz-status-grid__group={true}>
        {#if group !== undefined}
          <span
            class:bx--viz-status-grid__name={true}
            aria-hidden="true"
            use:overflowTitle><bdi>{key}</bdi></span
          >
        {/if}
        <ul
          class:bx--viz-status-grid__cells={true}
          aria-label={key || title || undefined}
        >
          {#each own as cell (cell.id)}
            {@const { color, shape } = looks[cell.state]}
            {@const isSelected = selectable && String(selected) === cell.id}
            {@const text = `${cell.label}, ${cell.state || noValueText}`}
            <li
              class:bx--viz-status-grid__cell={true}
              class:bx--viz-status-grid__cell--selected={isSelected}
              class:bx--viz-shape--small={shape === "small"}
              class:bx--viz-shape--striped={shape === "striped"}
              class:bx--viz-shape--hollow={shape === "hollow"}
              class:bx--viz-shape--outline={shape === "outline"}
              class:bx--viz-shape--none={shape === "none"}
              style:--bx-viz-color={color}
              on:mouseenter={(event) => enter(cell, event)}
              on:mouseleave={leave}
            >
              {#if selectable}
                <button
                  type="button"
                  class:bx--viz-status-grid__button={true}
                  tabindex={drawn[tabStop] === cell ? 0 : -1}
                  aria-pressed={isSelected}
                  aria-label={text}
                  on:click={(event) => select(cell, event)}
                  on:focus={(event) => {
                    focusedId = cell.id;
                    enter(cell, event);
                  }}
                  on:blur={leave}
                  on:keydown={onKeydown}
                ></button>
              {:else}
                <span class:bx--visually-hidden={true}>{text}</span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/each}
  </div>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
