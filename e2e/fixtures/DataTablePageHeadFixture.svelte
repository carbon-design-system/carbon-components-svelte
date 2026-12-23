<script lang="ts">
  import {
    Button,
    Content,
    DataTable,
    Header,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const wide = params.has("wide");
  const toolbar = params.has("toolbar");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const keys = [
    "region",
    "owner",
    "plan",
    "actual",
    "forecast",
    "variance",
  ] as const;
  const headers = [
    {
      key: "name" as const,
      value: "Cost center",
      width: wide ? "14rem" : undefined,
    },
    ...keys.slice(0, wide ? 6 : 3).map((key) => ({
      key,
      value: key[0].toUpperCase() + key.slice(1),
      width: wide ? "10rem" : undefined,
    })),
    {
      key: "edit" as const,
      value: "Edit",
      empty: true as const,
      width: wide ? "10rem" : undefined,
    },
  ];

  const rows = Array.from({ length: 30 }, (_, i) => ({
    id: `row-${i}`,
    name: `CC-${4100 + i}`,
    region: ["Americas", "EMEA", "APAC"][i % 3],
    owner: ["A. Rivera", "J. Chen", "M. Okafor"][(i * 2) % 3],
    plan: 1200 + i * 35,
    actual: 1100 + i * 37,
    forecast: 1180 + i * 36,
    variance: i - 12,
  }));

  let stickyHeader: boolean | "page" = "page";
</script>

<Header companyName="IBM" platformName="Budget" />
<Content>
  <Button size="small" on:click={() => (stickyHeader = false)}>Unstick</Button>
  {#each ["first", "second"] as id (id)}
    <div data-testid={id}>
      <DataTable
        sortable
        title="Cost centers, {id}"
        fixedLayout={wide}
        {stickyHeader}
        {headers}
        {rows}
      >
        {#if toolbar}
          <Toolbar sticky>
            <ToolbarContent>
              <ToolbarSearch persistent shouldFilterRows />
            </ToolbarContent>
          </Toolbar>
        {/if}
        <svelte:fragment slot="cell" let:cell let:row>
          {#if cell.key === "edit"}
            <Button kind="ghost" size="small">Edit {row.name}</Button>
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
    </div>
  {/each}
</Content>
