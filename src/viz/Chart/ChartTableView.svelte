<script>
  /** @restProps {div} */

  /** Specify the accessible name */
  export let label = "";

  /**
   * Specify the column headers. The first column names the rows.
   * @type {ReadonlyArray<string | number>}
   */
  export let columns = [];

  /**
   * Specify the rows, written as the chart writes its values.
   * @type {ReadonlyArray<{ key: string | number; name: string; cells: ReadonlyArray<string> }>}
   */
  export let rows = [];

  /** Specify how many columns from the start hold text. The others hold numbers. */
  export let textColumns = 1;
</script>

<!-- Focusable so a keyboard can scroll a table taller than the chart. -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  class:bx--viz-data-table={true}
  role="region"
  aria-label={label}
  tabindex="0"
  {...$$restProps}
>
  <table class:bx--data-table={true} class:bx--data-table--short={true}>
    <thead>
      <tr>
        {#each columns as column, i (column)}
          <th scope="col" class:bx--viz-data-table__number={i >= textColumns}>
            <div class:bx--table-header-label={true}>{column}</div>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row (row.key)}
        <tr>
          <th scope="row">{row.name}</th>
          {#each row.cells as cell, i (columns[i + 1])}
            <td class:bx--viz-data-table__number={i + 1 >= textColumns}
              >{cell}</td
            >
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
