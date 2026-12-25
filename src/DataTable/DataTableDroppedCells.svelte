<script>
  /**
   * The values of the columns that had no room, in a row's expanded part.
   */

  /** @type {ReadonlyArray<any>} */
  export let headers = [];

  /** @type {ReadonlyArray<any>} */
  export let cells = [];

  /**
   * Number of cells in the row itself
   * @type {number}
   */
  export let offset = 0;

  import DescriptionList from "../DescriptionList/DescriptionList.svelte";
  import DescriptionListItem from "../DescriptionList/DescriptionListItem.svelte";
  import { headerText } from "./data-table-utils.js";
</script>

<DescriptionList columns={2} class="bx--data-table-dropped">
  {#each cells as cell, index (cell.key)}
    <DescriptionListItem term={headerText(headers[index])}>
      <slot {cell} cellIndex={offset + index} />
    </DescriptionListItem>
  {/each}
</DescriptionList>
