<script>
  /**
   * @template {import("./DataTable.svelte").DataTableRow} [Row=import("./DataTable.svelte").DataTableRow]
   * @restProps {button}
   */

  /**
   * @typedef {"columnMenu" | "columnMenuFiltered" | "filterColumn" | "changeFilter" | "columnSort" | "sortTextAscending" | "sortTextDescending" | "sortNumberAscending" | "sortNumberDescending" | "sortDateAscending" | "sortDateDescending" | "notSorted" | "groupByColumn" | "stopGrouping" | "pinStart" | "pinEnd" | "unpinColumn" | "moveBefore" | "moveAfter" | "fitColumn" | "hideColumn" | "columnPosition" | "columnPinnedStart" | "columnPinnedEnd" | "columnUnpinned"} TableColumnMenuTranslationId
   */

  /**
   * @event change
   * Dispatched when a column is hidden, pinned or moved.
   * @type {object}
   * @property {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>} headers
   * @property {import("../utils/column-settings.js").ColumnSettings} settings
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select"} trigger
   */

  /**
   * @slot {{}} - Your own items, such as `MenuItem`. They follow the sort directions.
   */

  /**
   * @slot {{}} filter - A `TableColumnFilter`. The menu offers it for a header with `filter`.
   */

  /**
   * Specify the column. Pass the `header` of the table's `headerMenu` slot.
   * @type {import("./DataTable.svelte").DataTableHeader<Row>}
   */
  export let header;

  /**
   * Bind the table's header definitions to offer "Hide column", for every
   * column but the first. Pass the same array to `DataTable`.
   * @type {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>}
   * @bindable writable
   */
  export let headers = [];

  /** Set to `true` to offer grouping the rows by this column */
  export let groupable = false;

  /**
   * Bind the table's `groupBy`
   * @type {import("./DataTable.svelte").DataTableKey<Row> | ((row: Row) => string) | undefined}
   * @bindable writable
   */
  export let groupBy = undefined;

  /**
   * Set to `true` to offer pinning the column to an edge of the table. Bind
   * `headers` too. A column that is unpinned goes back to its old place.
   */
  export let pinnable = false;

  /** Set to `true` to offer trading places with a neighbor. Bind `headers` too. */
  export let movable = false;

  /**
   * Specify what the column holds, for the names of the sort directions:
   * "A to Z", "Smallest first" or "Oldest first". Unset, the first value of
   * the column decides, and a column aligned to the end holds numbers.
   * @type {"text" | "number" | "date" | undefined}
   */
  export let type = undefined;

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let open = false;

  /**
   * Obtain a reference to the trigger HTML element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    columnMenu: "columnMenu",
    columnMenuFiltered: "columnMenuFiltered",
    filterColumn: "filterColumn",
    changeFilter: "changeFilter",
    columnSort: "columnSort",
    sortTextAscending: "sortTextAscending",
    sortTextDescending: "sortTextDescending",
    sortNumberAscending: "sortNumberAscending",
    sortNumberDescending: "sortNumberDescending",
    sortDateAscending: "sortDateAscending",
    sortDateDescending: "sortDateDescending",
    notSorted: "notSorted",
    groupByColumn: "groupByColumn",
    stopGrouping: "stopGrouping",
    pinStart: "pinStart",
    pinEnd: "pinEnd",
    unpinColumn: "unpinColumn",
    moveBefore: "moveBefore",
    moveAfter: "moveAfter",
    fitColumn: "fitColumn",
    hideColumn: "hideColumn",
    columnPosition: "columnPosition",
    columnPinnedStart: "columnPinnedStart",
    columnPinnedEnd: "columnPinnedEnd",
    columnUnpinned: "columnUnpinned",
  });

  /**
   * Override the texts of the menu. `name` is the name of the column, or of
   * the neighbor in `moveBefore` and `moveAfter`. `columnPosition` is
   * announced after a move and has a `position` and a `total` too. Unset, it
   * uses `setTranslateContext`, which receives the same id and `params`, then
   * English.
   * @type {(id: TableColumnMenuTranslationId, params: { name: string; position?: number; total?: number }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id]
        .replace(
          "{name}",
          id === "groupByColumn" ? inSentence(params.name) : params.name,
        )
        .replace("{position}", String(params.position))
        .replace("{total}", String(params.total))
    );
  };

  import { createEventDispatcher, getContext, setContext, tick } from "svelte";
  import { readable, writable } from "svelte/store";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuItemRadioGroup from "../Menu/MenuItemRadioGroup.svelte";
  import MenuButton from "../MenuButton/MenuButton.svelte";
  import BuiltinFilter from "../icons/Filter.svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import { getAnnouncer } from "../utils/announcer.js";
  import {
    moveColumn,
    setColumnHidden,
    toColumnSettings,
  } from "../utils/column-settings.js";
  import { focusQuietly, returnFocus } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { idToken } from "../utils/id-token.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { isFilterActive } from "./column-filters.js";
  import { columnType, headerText } from "./data-table-utils.js";
  import { columnEdge } from "./number-column.js";
  import { orderByPin } from "./pinned-columns.js";

  const {
    Filter = BuiltinFilter,
    OverflowMenuVertical = BuiltinOverflowMenuVertical,
  } = getIconContext();

  const translate = getTranslateContext();
  const dispatch = createEventDispatcher();

  /** @type {Record<TableColumnMenuTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.columnMenu]: "{name} column",
    [translationIds.columnMenuFiltered]: "{name} column, filtered",
    [translationIds.filterColumn]: "Filter",
    [translationIds.changeFilter]: "Change filter",
    [translationIds.columnSort]: "Sort",
    [translationIds.sortTextAscending]: "A to Z",
    [translationIds.sortTextDescending]: "Z to A",
    [translationIds.sortNumberAscending]: "Smallest first",
    [translationIds.sortNumberDescending]: "Largest first",
    [translationIds.sortDateAscending]: "Oldest first",
    [translationIds.sortDateDescending]: "Newest first",
    [translationIds.notSorted]: "Not sorted",
    [translationIds.groupByColumn]: "Group by {name}",
    [translationIds.stopGrouping]: "Stop grouping",
    [translationIds.pinStart]: "Pin to start",
    [translationIds.pinEnd]: "Pin to end",
    [translationIds.unpinColumn]: "Unpin",
    [translationIds.moveBefore]: "Move before {name}",
    [translationIds.moveAfter]: "Move after {name}",
    [translationIds.fitColumn]: "Fit to content",
    [translationIds.hideColumn]: "Hide column",
    [translationIds.columnPosition]: "{name}, position {position} of {total}",
    [translationIds.columnPinnedStart]: "{name} pinned to start",
    [translationIds.columnPinnedEnd]: "{name} pinned to end",
    [translationIds.columnUnpinned]: "{name} unpinned",
  };

  /** @type {Record<"text" | "number" | "date", ["ascending" | "descending", TableColumnMenuTranslationId][]>} */
  const SORT_ITEMS = {
    text: [
      ["ascending", "sortTextAscending"],
      ["descending", "sortTextDescending"],
    ],
    number: [
      ["ascending", "sortNumberAscending"],
      ["descending", "sortNumberDescending"],
    ],
    date: [
      ["ascending", "sortDateAscending"],
      ["descending", "sortDateDescending"],
    ],
  };

  const CAPITALIZED = /^\p{Lu}\p{Ll}/u;

  const table = getContext("carbon:DataTable");
  const tableRows = table?.tableRows ?? readable([]);
  const tableSort = table?.tableSort ?? readable(undefined);
  /** @type {import("svelte/store").Readable<null | { canFit: (key: string) => boolean; fit: (key?: string) => void }>} */
  const columnSizing = table?.columnSizing ?? readable(null);

  /** @type {import("svelte/store").Readable<undefined | { filters: ReadonlyArray<import("./column-filters.js").DataTableFilter> }>} */
  const tableFilters = table?.tableFilters ?? readable(undefined);

  const filterHeader = writable(header);
  $: filterHeader.set(header);
  /** Whether the `filter` slot shows its form. */
  const filterOpen = writable(false);

  // The button stands across from the values.
  const layoutDirection = getLayoutDirection();
  /** @type {import("svelte/store").Writable<"start" | "end">} */
  const menuEdge = writable("end");
  $: menuEdge.set(
    columnEdge(header, resolveLayoutDirection($layoutDirection, ref)) === "end"
      ? "start"
      : "end",
  );

  /** Focus returns to the button, unless a click outside moved it. */
  async function closeFilter() {
    filterOpen.set(false);
    await tick();
    returnFocus(ref);
  }

  setContext("carbon:TableColumnMenu", {
    header: filterHeader,
    filterOpen,
    menuEdge,
    closeFilter,
  });

  $: name = headerText(header);
  $: filterable =
    Boolean($$slots.filter) &&
    /** @type {{ filter?: string }} */ (header).filter !== undefined;
  $: filtered = Boolean(
    $tableFilters?.filters.some(
      (filter) => filter.key === header.key && isFilterActive(filter),
    ),
  );
  $: sortable = $tableSort?.isSortable(header) ?? false;
  $: sorted =
    $tableSort && $tableSort.sortKey === header.key
      ? $tableSort.sortDirection
      : "none";
  $: clearable = !(
    /** @type {{ sortAlways?: boolean }} */ (header).sortAlways ??
    $tableSort?.sortAlways
  );
  $: sortType = type ?? columnType($tableRows, header);
  $: grouped = groupBy === header.key;
  // The first column names the row.
  $: hideable =
    headers.length > 0 &&
    headers.find((item) => !item.empty && !item.columnHidden)?.key !==
      header.key;
  $: listed = headers.some((item) => item.key === header.key);
  $: canPin = pinnable && listed;
  $: shown = visibleInOrder(headers);
  $: peers = shown.filter(
    ({ columnPinned }) => columnPinned === header.columnPinned,
  );
  $: place = peers.findIndex(({ key }) => key === header.key);
  $: before = movable && listed ? peers[place - 1] : undefined;
  $: after = movable && listed ? peers[place + 1] : undefined;
  $: fittable = $columnSizing?.canFit(header.key) ?? false;
  $: arrangeable = canPin || Boolean(before || after) || fittable;

  /**
   * @param {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>} headers
   */
  function visibleInOrder(headers) {
    const visible =
      /** @type {(import("./DataTable.svelte").DataTableNonEmptyHeader<Row> | import("./DataTable.svelte").DataTableComputedHeader<Row>)[]} */ (
        headers.filter((item) => !item.empty && !item.columnHidden)
      );
    return orderByPin(visible);
  }

  /**
   * "Region" reads as "Group by region", and "SKU" or "Q3 actual" stay.
   * @param {string} text
   */
  function inSentence(text) {
    return CAPITALIZED.test(text)
      ? text[0].toLowerCase() + text.slice(1)
      : text;
  }

  /** @param {"none" | "ascending" | "descending"} direction */
  function sort(direction) {
    if (direction !== sorted) table?.sortColumn(header.key, direction);
  }

  /** @param {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>} next */
  function commit(next) {
    headers = next;
    dispatch("change", { headers, settings: toColumnSettings(headers) });
  }

  /**
   * The button in the header of a column. A move can put it in a new element.
   * @param {string} cellId - The id of the menu's own header
   * @param {string} key
   */
  function buttonOf(cellId, key) {
    return document
      .getElementById(
        `${cellId.slice(0, -idToken(header.key).length)}${idToken(key)}`,
      )
      ?.querySelector("button");
  }

  /**
   * Pin, unpin or move the column. The focus goes with it.
   * @param {Parameters<typeof moveColumn>[2]} place
   */
  async function arrange(place) {
    const { key, columnPinned } = header;
    const cellId = ref?.closest("th")?.id ?? "";
    commit(moveColumn(headers, key, place));

    const order = visibleInOrder(headers);
    const position = translateWithId("columnPosition", {
      name,
      position: order.findIndex((item) => item.key === key) + 1,
      total: order.length,
    });
    const pinned = translateWithId(
      place.pinned === "start"
        ? "columnPinnedStart"
        : place.pinned === "end"
          ? "columnPinnedEnd"
          : "columnUnpinned",
      { name },
    );
    await tick();
    const button = ref?.isConnected ? ref : buttonOf(cellId, key);
    if (button) focusQuietly(button);
    getAnnouncer().announce(
      place.pinned === columnPinned ? position : `${pinned}. ${position}`,
      { channel: cellId, source: button },
    );
  }

  /** Hide the column, and move focus from its button to the next column. */
  async function hide() {
    const cellId = ref?.closest("th")?.id ?? "";
    const at = headers.findIndex((item) => item.key === header.key);
    const neighbors = [
      ...headers.slice(at + 1),
      ...headers.slice(0, at).reverse(),
    ];
    commit(setColumnHidden(headers, header.key, true));
    await tick();
    for (const { key } of neighbors) {
      const button = buttonOf(cellId, key);
      if (button) {
        button.focus();
        return;
      }
    }
  }
</script>

{#if sortable || filterable || groupable || arrangeable || hideable || $$slots.default}
  <MenuButton
    size="sm"
    intrinsicAlign={$menuEdge}
    icon={filtered ? Filter : OverflowMenuVertical}
    labelText={translateWithId(filtered ? "columnMenuFiltered" : "columnMenu", {
      name,
    })}
    {...$$restProps}
    data-filtered={filtered || $filterOpen ? "" : undefined}
    iconOnly
    bind:ref
    bind:open
    on:close
  >
    {#if sortable}
      <MenuItemRadioGroup
        labelText={translateWithId("columnSort", { name })}
        selectedId={sorted}
      >
        {#each SORT_ITEMS[sortType] as [direction, textId] (direction)}
          <MenuItem id={direction} on:click={() => sort(direction)}
            >{translateWithId(textId, { name })}</MenuItem
          >
        {/each}
        {#if clearable}
          <MenuItem id="none" on:click={() => sort("none")}
            >{translateWithId("notSorted", { name })}</MenuItem
          >
        {/if}
      </MenuItemRadioGroup>
    {/if}
    <slot />
    {#if sortable && (filterable || groupable)}<MenuDivider />{/if}
    {#if filterable}
      <MenuItem on:click={() => filterOpen.set(true)}
        >{translateWithId(filtered ? "changeFilter" : "filterColumn", {
          name,
        })}</MenuItem
      >
    {/if}
    {#if groupable}
      <MenuItem
        on:click={() => {
          groupBy = grouped
            ? undefined
            : /** @type {import("./DataTable.svelte").DataTableKey<Row>} */ (
                header.key
              );
        }}
        >{translateWithId(grouped ? "stopGrouping" : "groupByColumn", {
          name,
        })}</MenuItem
      >
    {/if}
    {#if arrangeable}
      {#if sortable || filterable || groupable}<MenuDivider />{/if}
      {#if canPin}
        {#if header.columnPinned}
          <MenuItem on:click={() => arrange({ pinned: undefined })}
            >{translateWithId("unpinColumn", { name })}</MenuItem
          >
        {:else}
          <MenuItem on:click={() => arrange({ pinned: "start" })}
            >{translateWithId("pinStart", { name })}</MenuItem
          >
          <MenuItem on:click={() => arrange({ pinned: "end" })}
            >{translateWithId("pinEnd", { name })}</MenuItem
          >
        {/if}
      {/if}
      {#if before}
        <MenuItem
          on:click={() =>
            arrange({ pinned: header.columnPinned, next: before.key })}
          >{translateWithId("moveBefore", {
            name: headerText(before),
          })}</MenuItem
        >
      {/if}
      {#if after}
        <MenuItem
          on:click={() =>
            arrange({
              pinned: header.columnPinned,
              next: after.key,
              after: true,
            })}
          >{translateWithId("moveAfter", { name: headerText(after) })}</MenuItem
        >
      {/if}
      {#if fittable}
        <MenuItem on:click={() => $columnSizing?.fit(header.key)}
          >{translateWithId("fitColumn", { name })}</MenuItem
        >
      {/if}
    {/if}
    {#if hideable}
      {#if sortable || filterable || groupable || arrangeable}
        <MenuDivider />
      {/if}
      <MenuItem on:click={hide}
        >{translateWithId("hideColumn", { name })}</MenuItem
      >
    {/if}
  </MenuButton>
  <slot name="filter" />
{/if}
