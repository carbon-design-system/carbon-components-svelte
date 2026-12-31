<script>
  import {
    breakpointObserver,
    Button,
    ContainedList,
    ContainedListItem,
    Content,
    DataTable,
    MultiSelect,
    Stack,
    Tearsheet,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import { tick } from "svelte";

  const kinds = ["Database", "API", "Web", "Cache"];
  const stages = ["Production", "Staging", "Development"];
  const cities = ["Frankfurt", "Dallas", "Tokyo", "London", "Sydney"];
  const rows = Array.from({ length: 1240 }, (_, i) => ({
    id: i,
    name: `srv-${String(i + 1).padStart(4, "0")}`,
    kind: kinds[i % 4],
    stage: stages[i % 3],
    city: cities[i % 5],
    cpu: 2 ** ((i % 7) + 1),
  }));
  const headers = [
    { key: "name", value: "Server" },
    { key: "stage", value: "Stage" },
    { key: "kind", value: "Kind", priority: 2 },
    { key: "city", value: "City", priority: 3 },
    { key: "cpu", value: "CPU", columnAlign: "end", priority: 4 },
  ];
  const fields = [
    { key: "kind", labelText: "Kind", label: "All kinds", values: kinds },
    { key: "stage", labelText: "Stage", label: "All stages", values: stages },
  ];

  const narrow = breakpointObserver().smallerThan("lg");

  let open = true;
  let added = [];
  let selectedRowIds = rows
    .filter((row) => row.kind === "Database" && row.stage === "Production")
    .map((row) => row.id);
  let chosen = { kind: [], stage: [] };
  /** @type {HTMLElement | null} */
  let title = null;
  /** @type {Record<string, HTMLButtonElement | null>} */
  let crosses = {};

  /** @type {import("carbon-components-svelte/src/DataTable/column-filters").DataTableFilter[]} */
  let filters = [];
  $: filters = Object.entries(chosen)
    .filter(([, values]) => values.length > 0)
    .map(([key, values]) => ({ key, op: "eq", values }));
  $: groups = groupRows(selectedRowIds);

  const countServers = (count) => `${count} server${count === 1 ? "" : "s"}`;

  function groupRows(ids) {
    const picked = new Set(ids);
    const byName = new Map();
    for (const row of rows) {
      if (!picked.has(row.id)) continue;
      const name = `${row.kind}, ${row.stage}`;
      byName.set(name, [...(byName.get(name) ?? []), row]);
    }
    return Array.from(byName, ([name, picks]) => ({
      name,
      text: picks.length === 1 ? picks[0].name : name,
      rowIds: picks.map((row) => row.id),
    })).sort((a, b) => b.rowIds.length - a.rowIds.length);
  }

  async function remove(rowIds, neighbor) {
    const gone = new Set(rowIds);
    selectedRowIds = selectedRowIds.filter((id) => !gone.has(id));
    await tick();
    // The button that was pressed is gone.
    (neighbor ? crosses[neighbor.name] : title)?.focus();
  }

  function openDialog() {
    // "Cancel" leaves what was added before.
    selectedRowIds = added;
    open = true;
  }
</script>

<Content>
  <Stack gap={5}>
    <p>{countServers(added.length)} in the maintenance window</p>
    <div>
      <Button kind="tertiary" on:click={openDialog}>Choose servers</Button>
    </div>
  </Stack>
</Content>

<Tearsheet
  bind:open
  flush
  titleText="Servers for the maintenance window"
  descriptionText="Sunday, January 10, 23:30 to 02:00"
>
  <div class="picker" class:narrow={$narrow}>
    <div class="table">
      {#if $narrow}
        <div class="filters">
          {#each fields as field (field.key)}
            <MultiSelect
              hideLabel
              size="lg"
              selectionDisplay="names"
              labelText={field.labelText}
              label={field.label}
              items={field.values.map((text) => ({ id: text, text }))}
              bind:selectedIds={chosen[field.key]}
            />
          {/each}
        </div>
      {/if}
      <div class="rows">
        <DataTable
          batchSelection
          fill
          stickyHeader
          virtualize
          bind:selectedRowIds
          {filters}
          {headers}
          {rows}
        >
          <Toolbar>
            <ToolbarContent>
              <ToolbarSearch
                persistent
                shouldFilterRows
                placeholder="Search {rows.length.toLocaleString('en')} servers"
              />
              {#if !$narrow}
                {#each fields as field (field.key)}
                  <div class="filter">
                    <MultiSelect
                      hideLabel
                      size="lg"
                      selectionDisplay="names"
                      labelText={field.labelText}
                      label={field.label}
                      items={field.values.map((text) => ({ id: text, text }))}
                      bind:selectedIds={chosen[field.key]}
                    />
                  </div>
                {/each}
              {/if}
            </ToolbarContent>
          </Toolbar>
        </DataTable>
      </div>
    </div>
    <div class="picked">
      <ContainedList>
        <span slot="labelChildren" tabindex="-1" bind:this={title}>
          Picked
          {#if selectedRowIds.length > 0}
            <span class="count">{selectedRowIds.length}</span>
          {/if}
        </span>
        <svelte:fragment slot="action">
          {#if selectedRowIds.length > 0}
            <Button kind="ghost" on:click={() => remove(selectedRowIds)}>
              Remove all
            </Button>
          {/if}
        </svelte:fragment>
        {#each groups as { name, text, rowIds }, i (name)}
          <ContainedListItem>
            <div class="group">
              {text}
              {#if rowIds.length > 1}
                <span class="count">{rowIds.length}</span>
              {/if}
            </div>
            <Button
              slot="action"
              kind="ghost"
              icon={Close}
              iconDescription="Remove {text}"
              tooltipPosition="left"
              bind:ref={crosses[name]}
              on:click={() => remove(rowIds, groups[i + 1] ?? groups[i - 1])}
            />
          </ContainedListItem>
        {:else}
          <ContainedListItem>
            <span class="count">Nothing picked</span>
          </ContainedListItem>
        {/each}
      </ContainedList>
    </div>
  </div>
  <svelte:fragment slot="actions">
    <Button kind="secondary" on:click={() => (open = false)}>Cancel</Button>
    <Button
      disabled={selectedRowIds.length === 0}
      on:click={() => {
        added = selectedRowIds;
        open = false;
      }}
    >
      Add
      {selectedRowIds.length > 0
        ? countServers(selectedRowIds.length)
        : "servers"}
    </Button>
  </svelte:fragment>
</Tearsheet>

<style>
  .picker {
    display: grid;
    block-size: 100%;
    grid-template-columns: minmax(0, 1fr) 20rem;
    grid-template-rows: minmax(0, 1fr);
  }

  .narrow {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 3fr) minmax(0, 2fr);
  }

  .table {
    display: flex;
    flex-direction: column;
    min-block-size: 0;
  }

  .rows {
    flex: 1;
    min-block-size: 0;
  }

  .filters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter {
    flex: none;
    border-inline-start: 1px solid var(--cds-border-subtle);
    inline-size: 13rem;
  }

  .picked {
    overflow-y: auto;
    border-inline-start: 1px solid var(--cds-border-subtle);
  }

  .narrow .picked {
    border-block-start: 1px solid var(--cds-border-subtle);
    border-inline-start: 0;
  }

  .group {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }

  .count {
    color: var(--cds-text-secondary);
    font-weight: 400;
  }
</style>
