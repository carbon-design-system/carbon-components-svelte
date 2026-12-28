<script>
  /**
   * @slot {{}} menu - A menu for the column, such as an icon-only `MenuButton`, across from the name.
   */

  /**
   * @typedef {"columnSortAscending" | "columnSortDescending" | "columnSortedAscending" | "columnSortedDescending" | "columnResize"} TableHeaderTranslationId
   */

  /** Set to `true` for the sortable variant */
  export let sortable = false;

  /**
   * Specify the sort direction.
   * @type {"none" | "ascending" | "descending"}
   */
  export let sortDirection = "none";

  /** Set to `true` if the column sorting */
  export let active = false;

  /**
   * The place of the column when more than one sorts the rows. Shown next to
   * the arrow. Set by `DataTable`.
   * @type {{ position: number; total: number } | undefined}
   */
  export let sortPosition = undefined;

  /**
   * Set to `false` to leave out the `menu` slot. Unset, the header has a
   * menu when the slot is filled.
   * @type {boolean | undefined}
   */
  export let hasMenu = undefined;

  /**
   * Specify the `scope` attribute
   * @type {"col" | "row" | "colgroup" | "rowgroup"}
   */
  export let scope = "col";

  /**
   * The width of the column in pixels, and how narrow and wide it can be
   * made. Adds a handle at the end of the header. Set by `DataTable`.
   * @type {{ width?: number; min: number; max: number } | undefined}
   */
  export let resize = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    columnSortAscending: "columnSortAscending",
    columnSortDescending: "columnSortDescending",
    columnSortedAscending: "columnSortedAscending",
    columnSortedDescending: "columnSortedDescending",
    columnResize: "columnResize",
  });

  /**
   * Override the default translation ids. `columnSortedAscending` and
   * `columnSortedDescending` have a `position` and a `total`. Unset, it uses
   * `setTranslateContext`, then English.
   * @type {(id: TableHeaderTranslationId, params?: { position: number; total: number }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id]
        .replace("{position}", String(params?.position))
        .replace("{total}", String(params?.total))
    );
  };

  /** Set an id for the top-level element */
  export let id = useId("table-header");

  import { getContext, onMount } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinArrowsVertical from "../icons/ArrowsVertical.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import TableResizeHandle from "./TableResizeHandle.svelte";

  const { ArrowUp = BuiltinArrowUp, ArrowsVertical = BuiltinArrowsVertical } =
    getIconContext();

  const translate = getTranslateContext();

  const defaultTranslations = {
    [translationIds.columnSortAscending]:
      "Sort rows by this header in ascending order",
    [translationIds.columnSortDescending]:
      "Sort rows by this header in descending order",
    [translationIds.columnSortedAscending]:
      "Sorted ascending, {position} of {total}",
    [translationIds.columnSortedDescending]:
      "Sorted descending, {position} of {total}",
    [translationIds.columnResize]: "Resize column",
  };

  $: showMenu = hasMenu ?? $$slots.menu;
  $: translationId = active
    ? sortDirection === "descending"
      ? translationIds.columnSortAscending
      : translationIds.columnSortDescending
    : translationIds.columnSortAscending;
  $: ariaLabel =
    translateWithId?.(translationId) ?? defaultTranslations[translationId];

  $: sortPositionId = sortPosition ? `${id}-sort-position` : undefined;
  $: labelId = `${id}-label`;
  $: resizeLabel =
    translateWithId?.(translationIds.columnResize) ??
    defaultTranslations[translationIds.columnResize];

  // Inside a DataTable, an active AI label marks the whole column.
  const setColumnAILabel = getContext("carbon:DataTable")?.setColumnAILabel;

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot. A DataTable
   * fills every header's slot from `headerDecorator`, which can hold a label
   * for some columns only, so it starts unset there.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable(
    $$slots.decorator && !setColumnAILabel ? "active" : undefined,
  );
  $: setColumnAILabel?.(id, $aiLabelState === "active");
  onMount(() => () => setColumnAILabel?.(id, false));
</script>

{#if sortable}
  <th
    {id}
    aria-sort={active && !(sortPosition && sortPosition.position > 1)
      ? sortDirection
      : "none"}
    {scope}
    aria-labelledby={resize ? labelId : undefined}
    data-header={id}
    class:bx--table-header--resizable={resize !== undefined}
    class:bx--table-header--ai-label={$aiLabelState === "active"}
    class:bx--table-header--menu={showMenu}
    {...$$restProps}
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    {#if $$slots.decorator}
      <div class:bx--table-sort__decorator-wrapper={true}>
        <button
          type="button"
          class:bx--table-sort={true}
          class:bx--table-sort--active={active}
          class:bx--table-sort--ascending={active &&
            sortDirection === "descending"}
          aria-describedby={sortPositionId}
          on:click
          on:keydown
          on:mousedown
        >
          {#if sortPosition}
            <span aria-hidden="true" class:bx--table-sort__position={true}
              >{sortPosition.position}</span
            >
          {/if}
          <div
            id={resize ? labelId : undefined}
            class:bx--table-header-label={true}
          >
            <slot />
          </div>
          <ArrowUp
            size={20}
            aria-label={ariaLabel}
            class="bx--table-sort__icon"
          />
          <ArrowsVertical
            size={20}
            aria-label={ariaLabel}
            class="bx--table-sort__icon-unsorted"
          />
        </button>
        <Decorator
          class="bx--table-sort__decorator"
          state={aiLabelState}
          labelAlign="start"
        >
          <slot name="decorator" />
        </Decorator>
      </div>
    {:else}
      <button
        type="button"
        class:bx--table-sort={true}
        class:bx--table-sort--active={active}
        class:bx--table-sort--ascending={active &&
          sortDirection === "descending"}
        aria-describedby={sortPositionId}
        on:click
        on:keydown
        on:mousedown
      >
        {#if sortPosition}
          <span aria-hidden="true" class:bx--table-sort__position={true}
            >{sortPosition.position}</span
          >
        {/if}
        <div
          id={resize ? labelId : undefined}
          class:bx--table-header-label={true}
        >
          <slot />
        </div>
        <ArrowUp
          size={20}
          aria-label={ariaLabel}
          class="bx--table-sort__icon"
        />
        <ArrowsVertical
          size={20}
          aria-label={ariaLabel}
          class="bx--table-sort__icon-unsorted"
        />
      </button>
    {/if}
    {#if sortPosition}
      <span id={sortPositionId} hidden
        >{translateWithId(
          sortDirection === "descending"
            ? translationIds.columnSortedDescending
            : translationIds.columnSortedAscending,
          sortPosition,
        )}</span
      >
    {/if}
    {#if showMenu}
      <div class:bx--table-header__menu={true}><slot name="menu" /></div>
    {/if}
    {#if resize}
      <TableResizeHandle
        id="{id}-resize"
        {labelId}
        label={resizeLabel}
        {resize}
      />
    {/if}
  </th>
{:else}
  <th
    {id}
    {scope}
    aria-labelledby={resize ? labelId : undefined}
    data-header={id}
    class:bx--table-header--resizable={resize !== undefined}
    class:bx--table-header--ai-label={$aiLabelState === "active"}
    class:bx--table-header--menu={showMenu}
    {...$$restProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    <div id={resize ? labelId : undefined} class:bx--table-header-label={true}>
      <slot />
      {#if $$slots.decorator}
        <Decorator
          class="bx--table-header-label--decorator-inner"
          state={aiLabelState}
          labelAlign="start"
        >
          <slot name="decorator" />
        </Decorator>
      {/if}
    </div>
    {#if showMenu}
      <div class:bx--table-header__menu={true}><slot name="menu" /></div>
    {/if}
    {#if resize}
      <TableResizeHandle
        id="{id}-resize"
        {labelId}
        label={resizeLabel}
        {resize}
      />
    {/if}
  </th>
{/if}
