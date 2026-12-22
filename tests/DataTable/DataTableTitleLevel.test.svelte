<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableContainer from "carbon-components-svelte/DataTable/TableContainer.svelte";
  import Heading from "carbon-components-svelte/Heading/Heading.svelte";
  import Section from "carbon-components-svelte/Heading/Section.svelte";
  import type { ComponentProps } from "svelte";

  export let headingLevel: ComponentProps<DataTable>["headingLevel"] =
    undefined;
</script>

<DataTable title="Outside" {headingLevel} />
<TableContainer title="Container outside" {headingLevel} />

<Section>
  <Heading>Billing and usage</Heading>
  <DataTable title="Invoices" {headingLevel} />
  <TableContainer title="Container" {headingLevel} />
</Section>
