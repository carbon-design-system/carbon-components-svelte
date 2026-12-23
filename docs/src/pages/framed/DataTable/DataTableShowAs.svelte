<script>
  import {
    Button,
    DataTable,
    downloadFile,
    MenuItem,
    MenuItemRadioGroup,
    showAs,
    TableColumnMenu,
    toCsv,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const rows = [
    { service: "Virtual servers", november: 43150, december: 42240 },
    { service: "Kubernetes", november: 43330, december: 42290 },
    { service: "Object storage", november: 27550, december: 28290 },
    { service: "Databases", november: undefined, december: 18310 },
    { service: "Event streams", november: 8700, december: undefined },
    { service: "Code engine", november: 7120, december: 7310 },
  ].map((row) => ({ ...row, id: row.service }));

  const headers = [
    { key: "service", value: "Service" },
    { key: "november", value: "November", columnAlign: "end" },
    { key: "december", value: "December", columnAlign: "end" },
  ];
  /** @type {Mode[]} */
  const choices = ["value", "share", "rank", "running", "change"];
  const previous = { december: "november" };
  /** @typedef {"value" | "share" | "rank" | "running" | "change"} Mode */
  /** @type {Record<Mode, string>} */
  const names = {
    value: "Value",
    share: "Share of total",
    rank: "Rank",
    running: "Running total",
    change: "Change from November",
  };
  const units = {
    value: "USD",
    share: "% of total",
    rank: "Rank, largest is 1",
    running: "USD, running total",
    change: "% from November",
  };

  /** @type {Record<string, Mode>} */
  let modes = { november: "value", december: "share" };
  let query = "";
  let sortKey = null;
  let sortDirection = "none";

  // A change sorts by the change, and everything else by the value.
  function sortRows(rows, key, direction, modes) {
    if (key === null) return rows;
    const { shown } = showAs(rows, column(key), modes[key]);
    const sortBy = (row) =>
      modes[key] === "change" ? shown.get(row.id) : row[key];
    const sign = direction === "descending" ? -1 : 1;
    return [...rows].sort((a, b) => {
      const [x, y] = [sortBy(a) ?? null, sortBy(b) ?? null];
      if (x === null || y === null) return (x === null) - (y === null);
      return sign * (x > y ? 1 : x < y ? -1 : 0);
    });
  }

  const column = (key) => ({ key, previous: previous[key] });

  function format(value, mode) {
    if (value === undefined) return "–";
    if (value === null) return "New";
    if (mode !== "share" && mode !== "change") {
      return value.toLocaleString("en-US");
    }
    return value.toLocaleString("en-US", {
      style: "percent",
      minimumFractionDigits: 1,
      signDisplay: mode === "change" ? "exceptZero" : "auto",
    });
  }

  $: sorted = sortRows(rows, sortKey, sortDirection, modes);
  $: found = sorted.filter((row) =>
    row.service.toLowerCase().includes(query.toLowerCase()),
  );
  $: results = {
    november: showAs(found, column("november"), modes.november, rows),
    december: showAs(found, column("december"), modes.december, rows),
  };

  // Percents are plain numbers, so that a spreadsheet can use them.
  function download() {
    const csvHeaders = headers.map((header) => {
      const mode = modes[header.key];
      if (!mode) return header;
      const scale = mode === "share" || mode === "change" ? 100 : 1;
      return {
        ...header,
        value: `${header.value} (${units[mode]})`,
        display: (_, row) => {
          const value = results[header.key].shown.get(row.id);
          return value == null ? "" : value * scale;
        },
      };
    });
    downloadFile(toCsv(csvHeaders, found), "cloud-cost.csv", "text/csv");
  }
</script>

<DataTable
  title="Cloud cost"
  description="All accounts, December 2026"
  sortable
  externalSort
  {headers}
  rows={found}
  bind:sortKey
  bind:sortDirection
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch
        persistent
        placeholder="Find a service"
        bind:value={query}
      />
      <Button on:click={download}>Download</Button>
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="cellHeader" let:header>
    {header.value}
    {#if modes[header.key]}
      <div class="unit">{units[modes[header.key]]}</div>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="headerMenu" let:header>
    <TableColumnMenu {header}>
      {#if modes[header.key]}
        <MenuItem labelText="Show as">
          <MenuItemRadioGroup
            labelText="Show {header.value} as"
            selectedId={modes[header.key]}
          >
            {#each choices as mode (mode)}
              {#if mode !== "change" || previous[header.key]}
                <MenuItem
                  id={mode}
                  on:click={() => (modes = { ...modes, [header.key]: mode })}
                >
                  {names[mode]}
                </MenuItem>
              {/if}
            {/each}
          </MenuItemRadioGroup>
        </MenuItem>
      {/if}
    </TableColumnMenu>
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if results[cell.key]}
      {format(results[cell.key].shown.get(row.id), modes[cell.key])}
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="footerCell" let:header>
    {#if results[header.key]}
      {format(results[header.key].total, modes[header.key])}
    {:else}
      Total, {found.length} of {rows.length} services
    {/if}
  </svelte:fragment>
</DataTable>

<style>
  .unit {
    font-size: 0.75rem;
    font-weight: 400;
    line-height: 1rem;
  }
</style>
