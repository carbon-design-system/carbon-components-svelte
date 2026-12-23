<script>
  import {
    Breakpoint,
    Button,
    Content,
    DataTable,
    DescriptionList,
    DescriptionListItem,
    Header,
    Link,
    Pagination,
    SidePanel,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import ChevronUp from "carbon-icons-svelte/lib/ChevronUp.svelte";
  import { tick } from "svelte";

  const suppliers = ["Northwind Cabling", "Halden Power", "Orbis Networks"];
  const statuses = ["Waiting for approval", "Approved", "Delivered"];

  const rows = Array.from({ length: 24 }, (_, i) => ({
    id: `PO-${48201 + i}`,
    supplier: suppliers[(i * 2) % 3],
    status: statuses[(i * 5 + (i % 2)) % 3],
    amount: 1200 + ((i * 7919) % 9000),
  }));

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
    {
      key: "amount",
      value: "Amount, USD",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];

  /** @type {ReadonlyArray<string>} */
  let displayedRowIds = [];
  /** @type {Record<string, HTMLAnchorElement | null>} */
  let links = {};
  let current = "";
  let open = false;
  let page = 1;
  let pageSize = 5;
  /** @type {"sm" | "md" | "lg" | "xlg" | "max" | undefined} */
  let size;

  $: order = rows.find((row) => row.id === current);
  $: position = displayedRowIds.indexOf(current);
  // Turn to the page that holds the open row.
  $: if (position >= 0) page = Math.floor(position / pageSize) + 1;

  function show(id) {
    current = id;
    open = true;
  }

  async function step(by) {
    current = displayedRowIds[position + by];
    await tick();
    links[current]?.scrollIntoView({ block: "nearest" });
  }
</script>

<Breakpoint bind:size />
<Header companyName="IBM" platformName="Procurement" />
<Content>
  <DataTable
    sortable
    {headers}
    {rows}
    {page}
    {pageSize}
    highlightedRowIds={open ? [current] : []}
    bind:displayedRowIds
    on:click:row={({ detail }) => {
      // A link or button in the row does its own job.
      if (!detail.target.closest("a, button")) show(detail.row.id);
    }}
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch
          persistent
          shouldFilterRows
          placeholder="Find an order"
        />
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="cell" let:row let:cell>
      {#if cell.key === "id"}
        {@const isCurrent = open && row.id === current}
        <Link
          bind:ref={links[row.id]}
          href="#{row.id}"
          aria-current={isCurrent ? "true" : undefined}
          style={isCurrent
            ? "color: var(--cds-text-primary); font-weight: 600"
            : undefined}
          on:click={(event) => {
            // Leave a click that opens a new tab to the browser.
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            show(row.id);
          }}
        >
          {cell.value}
        </Link>
      {:else}
        {cell.display ? cell.display(cell.value, row) : cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
  <Pagination
    totalItems={displayedRowIds.length}
    pageSizes={[5, 10, 20]}
    bind:page
    bind:pageSize
  />
</Content>

<SidePanel
  bind:open
  size={size === "sm" ? "md" : "sm"}
  slideIn={size !== "sm"}
  selectorPageContent="#main-content"
  labelText={order?.supplier}
  titleText={current}
  returnFocusTo={() => links[current] ?? null}
>
  <svelte:fragment slot="headerActions" let:buttonSize>
    <Button
      kind="ghost"
      size={buttonSize}
      icon={ChevronUp}
      iconDescription="Previous order"
      disabled={position <= 0}
      on:click={() => step(-1)}
    />
    <Button
      kind="ghost"
      size={buttonSize}
      icon={ChevronDown}
      iconDescription="Next order"
      disabled={position === displayedRowIds.length - 1}
      on:click={() => step(1)}
    />
  </svelte:fragment>
  <span slot="subtitleChildren" role="status">
    {position < 0
      ? "Not in the filtered list"
      : `${position + 1} of ${displayedRowIds.length} orders`}
  </span>
  {#if order}
    <DescriptionList>
      <DescriptionListItem term="Status">{order.status}</DescriptionListItem>
      <DescriptionListItem term="Amount">
        ${order.amount.toLocaleString("en-US")}
      </DescriptionListItem>
    </DescriptionList>
  {/if}
</SidePanel>
