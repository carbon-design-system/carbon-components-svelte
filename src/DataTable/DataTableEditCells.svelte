<script>
  /**
   * The cells of a row in a table with `editable` columns. Apart from the
   * markup in `DataTable`, so that other tables don't pay for it.
   * @event {{ event: MouseEvent & { currentTarget: EventTarget & HTMLTableCellElement }; cell: any }} select
   */

  /**
   * Id of the table
   * @type {string}
   */
  export let id;

  /** @type {ReadonlyArray<any>} */
  export let cells = [];

  /** @type {string | undefined} */
  export let rowHeader = undefined;

  /**
   * The ids of the headings above each column, by header key.
   * @type {Record<string, string>}
   */
  export let headerIds = {};

  /** The key of the column with the buttons */
  export let actionsKey = "";

  /** Set to `true` for a row that can be edited. */
  export let editable = false;

  /** Set to `true` to show the fields. */
  export let open = false;

  /**
   * The row's unsaved values.
   * @type {Readonly<Record<string, any>> | undefined}
   */
  export let changes = undefined;

  /** @type {(cell: any) => string} */
  export let changedText;

  /** @type {(cell: any, cellIndex: number) => string | undefined} */
  export let getClass;

  /** @type {Set<string>} */
  export let aiLabelColumns;

  /** @type {import("./pinned-columns.js").Pins | null} */
  export let pins = null;

  /** @type {Record<string, string> | undefined} */
  export let stackedLabels = undefined;

  import { createEventDispatcher } from "svelte";
  import { idToken } from "../utils/id-token.js";

  const dispatch = createEventDispatcher();
</script>

{#each cells as cell, cellIndex (cell.key)}
  {#if cell.key === actionsKey}
    <td
      class={pins?.columns[cell.key]?.class}
      style={pins?.columns[cell.key]?.style}
      class:bx--table-cell={true}
      class:bx--table-column-edit={true}
    >
      <slot name="actions" />
    </td>
  {:else}
    {@const hasField = open && Boolean(cell.editable)}
    {@const isChanged = changes !== undefined && cell.key in changes}
    <!-- Without `headers` next to a row header, which it would leave out. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <svelte:element
      this={cell.key === rowHeader ? "th" : "td"}
      scope={cell.key === rowHeader ? "row" : undefined}
      headers={rowHeader !== undefined || cell.empty
        ? undefined
        : headerIds[cell.key]}
      class={[
        "bx--table-cell",
        getClass(cell, cellIndex),
        cell.empty && cell.columnMenu && "bx--table-column-menu",
        aiLabelColumns.has(`${id}-${idToken(cell.key)}`) &&
          "bx--table-cell--column-ai-label",
        editable && !open && cell.editable && "bx--table-cell--editable",
        hasField && "bx--table-cell--editing",
        isChanged && "bx--table-cell--changed",
      ]
        .filter(Boolean)
        .join(" ")}
      style={pins?.columns[cell.key]?.style}
      data-stacked-label={stackedLabels?.[cell.key]}
      data-edit-key={cell.editable ? cell.key : undefined}
      on:click={(event) => dispatch("select", { event, cell })}
    >
      {#if hasField}
        <div class:bx--table-cell__field={true}>
          <slot name="field" {cell} />
        </div>
        <!-- Holds the width of the column. -->
        <div aria-hidden="true" class:bx--table-cell__sizer={true}>
          <slot {cell} {cellIndex} />
        </div>
      {:else}
        <slot {cell} {cellIndex} />
        {#if isChanged}
          <span class:bx--visually-hidden={true}>{changedText(cell)}</span>
        {/if}
      {/if}
    </svelte:element>
  {/if}
{/each}
