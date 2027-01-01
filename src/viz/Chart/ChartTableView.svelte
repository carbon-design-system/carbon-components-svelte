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

  /**
   * Specify how many columns from the start hold text, or for each column
   * whether it does. The others hold numbers.
   * @type {number | ReadonlyArray<boolean>}
   */
  export let textColumns = 1;

  // Two columns can have the same name.
  $: heads = columns.map((name, index) => ({
    name,
    index,
    isNumber:
      typeof textColumns === "number"
        ? index >= textColumns
        : !textColumns[index],
  }));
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
        {#each heads as { name, index, isNumber } (index)}
          <th scope="col" class:bx--viz-data-table__number={isNumber}>
            <div class:bx--table-header-label={true}>{name}</div>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row (row.key)}
        <tr>
          <th scope="row">{row.name}</th>
          {#each heads.slice(1) as { index, isNumber } (index)}
            <td class:bx--viz-data-table__number={isNumber}
              >{row.cells[index - 1]}</td
            >
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
