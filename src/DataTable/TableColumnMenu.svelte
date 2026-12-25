<script>
  /**
   * @template {import("./DataTable.svelte").DataTableRow} [Row=import("./DataTable.svelte").DataTableRow]
   * @restProps {button}
   */

  /**
   * @typedef {"columnMenu" | "columnSort" | "sortTextAscending" | "sortTextDescending" | "sortNumberAscending" | "sortNumberDescending" | "sortDateAscending" | "sortDateDescending" | "notSorted" | "groupByColumn" | "stopGrouping" | "hideColumn"} TableColumnMenuTranslationId
   */

  /**
   * @event change
   * Dispatched when a column is hidden.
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
    hideColumn: "hideColumn",
  });

  /**
   * Override the texts of the menu. `name` is the name of the column. Unset,
   * it uses `setTranslateContext`, which receives the same id and `params`,
   * then English.
   * @type {(id: TableColumnMenuTranslationId, params: { name: string }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(
        "{name}",
        id === "groupByColumn" ? inSentence(params.name) : params.name,
      )
    );
  };

  import { createEventDispatcher, getContext, tick } from "svelte";
  import { readable } from "svelte/store";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuItemRadioGroup from "../Menu/MenuItemRadioGroup.svelte";
  import MenuButton from "../MenuButton/MenuButton.svelte";
  import {
    setColumnHidden,
    toColumnSettings,
  } from "../utils/column-settings.js";
  import { idToken } from "../utils/id-token.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { columnType, headerText } from "./data-table-utils.js";

  const translate = getTranslateContext();
  const dispatch = createEventDispatcher();

  /** @type {Record<TableColumnMenuTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.columnMenu]: "{name} column",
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
    [translationIds.hideColumn]: "Hide column",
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

  $: name = headerText(header);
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
    headers.find((item) => !item.empty)?.key !== header.key;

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

  /** Hide the column, and move focus from its button to the next column. */
  async function hide() {
    const cellId = ref?.closest("th")?.id ?? "";
    const at = headers.findIndex((item) => item.key === header.key);
    const neighbors = [
      ...headers.slice(at + 1),
      ...headers.slice(0, at).reverse(),
    ];
    headers = setColumnHidden(headers, header.key, true);
    dispatch("change", { headers, settings: toColumnSettings(headers) });
    await tick();
    const prefix = cellId.slice(0, -idToken(header.key).length);
    for (const { key } of neighbors) {
      const button = document
        .getElementById(`${prefix}${idToken(key)}`)
        ?.querySelector("button");
      if (button) {
        button.focus();
        return;
      }
    }
  }
</script>

{#if sortable || groupable || hideable || $$slots.default}
  <MenuButton
    size="sm"
    intrinsicAlign={header.columnAlign === "end" ? "start" : "end"}
    labelText={translateWithId("columnMenu", { name })}
    {...$$restProps}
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
    {#if groupable}
      {#if sortable}<MenuDivider />{/if}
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
    {#if hideable}
      {#if sortable || groupable}<MenuDivider />{/if}
      <MenuItem on:click={hide}
        >{translateWithId("hideColumn", { name })}</MenuItem
      >
    {/if}
  </MenuButton>
{/if}
