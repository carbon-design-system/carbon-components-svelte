<script>
  /**
   * The cells of a row with `rowHeader`. Apart from the markup in
   * `DataTable`, as a choice of element per cell slows every table down.
   * @event {{ event: MouseEvent & { currentTarget: EventTarget & HTMLTableCellElement }; cell: any }} select
   */

  /**
   * Id of the table
   * @type {string}
   */
  export let id;

  /** @type {ReadonlyArray<any>} */
  export let cells = [];

  /** @type {string} */
  export let rowHeader;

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

<!-- Without `headers`, which would leave the row header out. -->
{#each cells as cell, cellIndex (cell.key)}
  {#if cell.key === rowHeader}
    <th
      scope="row"
      class={getClass(cell, cellIndex)}
      style={pins?.columns[cell.key]?.style}
      data-stacked-label={stackedLabels?.[cell.key]}
      class:bx--table-cell={true}
      class:bx--table-cell--column-ai-label={aiLabelColumns.has(
        `${id}-${idToken(cell.key)}`,
      )}
      on:click={(event) => dispatch("select", { event, cell })}
    >
      <slot {cell} {cellIndex} />
    </th>
  {:else}
    <td
      class={getClass(cell, cellIndex)}
      style={pins?.columns[cell.key]?.style}
      data-stacked-label={stackedLabels?.[cell.key]}
      class:bx--table-cell={true}
      class:bx--table-column-menu={cell.empty && cell.columnMenu}
      class:bx--table-cell--column-ai-label={aiLabelColumns.has(
        `${id}-${idToken(cell.key)}`,
      )}
      on:click={(event) => dispatch("select", { event, cell })}
    >
      <slot {cell} {cellIndex} />
    </td>
  {/if}
{/each}
