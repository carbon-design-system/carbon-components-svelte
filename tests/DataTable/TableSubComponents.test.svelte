<script lang="ts">
  import Table from "carbon-components-svelte/DataTable/Table.svelte";
  import TableBody from "carbon-components-svelte/DataTable/TableBody.svelte";
  import TableCell from "carbon-components-svelte/DataTable/TableCell.svelte";
  import TableFoot from "carbon-components-svelte/DataTable/TableFoot.svelte";
  import TableHead from "carbon-components-svelte/DataTable/TableHead.svelte";
  import TableRow from "carbon-components-svelte/DataTable/TableRow.svelte";

  export let testComponent:
    | "Table"
    | "TableBody"
    | "TableCell"
    | "TableRow"
    | "TableHead"
    | "TableFoot" = "Table";

  export let slotContent = "";
  export let onevent: ((name: string) => void) | undefined = undefined;
</script>

{#if testComponent === "Table"}
  <Table {...$$restProps} />
{:else if testComponent === "TableBody"}
  <TableBody {...$$restProps}>{slotContent}</TableBody>
{:else if testComponent === "TableCell"}
  <TableCell
    on:click={() => onevent?.("click")}
    on:mouseover={() => onevent?.("mouseover")}
    on:mouseenter={() => onevent?.("mouseenter")}
    on:mouseleave={() => onevent?.("mouseleave")}
    {...$$restProps}
  >
    {slotContent}
  </TableCell>
{:else if testComponent === "TableRow"}
  <TableRow
    on:click={() => onevent?.("click")}
    on:mouseover={() => onevent?.("mouseover")}
    on:mouseenter={() => onevent?.("mouseenter")}
    on:mouseleave={() => onevent?.("mouseleave")}
    {...$$restProps}
  >
    {slotContent}
  </TableRow>
{:else if testComponent === "TableHead"}
  <TableHead
    on:click={() => onevent?.("click")}
    on:mouseover={() => onevent?.("mouseover")}
    on:mouseenter={() => onevent?.("mouseenter")}
    on:mouseleave={() => onevent?.("mouseleave")}
    {...$$restProps}
  >
    {slotContent}
  </TableHead>
{:else if testComponent === "TableFoot"}
  <TableFoot {...$$restProps}>{slotContent}</TableFoot>
{/if}
