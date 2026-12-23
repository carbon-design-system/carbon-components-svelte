<script>
  import {
    Button,
    countSelectedRows,
    DataTable,
    getSelectedRowIds,
    InlineNotification,
    Modal,
    Pagination,
    Select,
    selectAllRows,
    SelectItem,
    Stack,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    updateSelectedRows,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
  ];
  const suppliers = ["Northwind Cabling", "Halden Power", "Orbis Networks"];

  // Mock orders held by the server.
  let database = Array.from({ length: 1240 }, (_, i) => ({
    id: `PO-${48000 + i}`,
    supplier: suppliers[i % 3],
    status: i % 2 ? "Approved" : "Waiting",
  }));

  // Simulate a request for one page of the matching rows.
  function fetchPage(filters, pageNumber, size) {
    const found = database.filter(
      (row) => !filters.status || row.status === filters.status,
    );
    return new Promise((resolve) => {
      setTimeout(
        () =>
          resolve({
            rows: found.slice((pageNumber - 1) * size, pageNumber * size),
            total: found.length,
          }),
        250,
      );
    });
  }

  // The server finds the rows again, from the filters or the ids.
  function approve(request) {
    const isSelected = (row) =>
      request.mode === "all"
        ? (!request.filters.status || row.status === request.filters.status) &&
          !request.except.includes(row.id)
        : request.ids.includes(row.id);
    const changed = database.filter(isSelected).length;
    database = database.map((row) =>
      isSelected(row) ? { ...row, status: "Approved" } : row,
    );
    return Promise.resolve(changed);
  }

  let filters = { status: "Waiting" };
  let page = 1;
  let pageSize = 5;
  let rows = [];
  let total = 0;
  let loading = false;
  let request = 0;

  const none = { mode: "some", ids: [] };
  /** @type {any} */
  let selection = none;
  let selectedRowIds = [];
  /** @type {HTMLButtonElement | null} */
  let approveButton = null;
  let asking = false;
  let approved = 0;

  $: load(filters, page, pageSize);
  $: handleCheck(selectedRowIds);
  $: count = countSelectedRows(selection);
  $: canSelectAll =
    selection.mode === "some" &&
    rows.length > 0 &&
    selectedRowIds.length === rows.length &&
    total > count;

  async function load(nextFilters, nextPage, size) {
    const id = ++request;
    loading = true;
    const answer = await fetchPage(nextFilters, nextPage, size);
    // A newer request replaced this one: keep its rows.
    if (id !== request) return;
    ({ rows, total } = answer);
    loading = false;
    select(selection);
  }

  function select(next) {
    selection = next;
    selectedRowIds = getSelectedRowIds(selection, rows);
  }

  function handleCheck(ids) {
    selection = updateSelectedRows(selection, rows, ids);
  }

  async function selectAll() {
    select(selectAllRows(filters, total));
    await tick();
    approveButton?.focus();
  }

  function handleFilter(status) {
    // A selection of every match belongs to its filters.
    if (selection.mode === "all") select(none);
    filters = { status };
    page = 1;
  }

  async function handleApprove() {
    asking = false;
    approved = await approve(selection);
    select(none);
    page = 1;
    // Load the page again, with the same filters.
    filters = { ...filters };
  }
</script>

<Stack gap={5}>
  {#if approved > 0}
    <InlineNotification
      lowContrast
      kind="success"
      title="Orders approved"
      subtitle="{approved} orders were approved."
      on:close={() => (approved = 0)}
    />
  {/if}
  <Select
    inline
    labelText="Status"
    selected={filters.status}
    on:update={({ detail }) => handleFilter(detail)}
  >
    <SelectItem value="" text="Any" />
    <SelectItem value="Waiting" />
    <SelectItem value="Approved" />
  </Select>
  <div>
    <DataTable
      aria-busy={loading}
      batchSelection
      bind:selectedRowIds
      title="Purchase orders"
      {headers}
      {rows}
    >
      <Toolbar>
        <ToolbarBatchActions
          totalSelected={count}
          formatTotalSelected={(selected) =>
            selected === total && total > rows.length
              ? `All ${selected} orders selected`
              : `${selected} order${selected === 1 ? "" : "s"} selected`}
          on:cancel={(event) => {
            // The table would only clear this page.
            event.preventDefault();
            select(none);
          }}
        >
          {#if canSelectAll}
            <Button on:click={selectAll}>Select all {total}</Button>
          {/if}
          <Button bind:ref={approveButton} on:click={() => (asking = true)}>
            Approve
          </Button>
        </ToolbarBatchActions>
        <ToolbarContent>
          <Button>New order</Button>
        </ToolbarContent>
      </Toolbar>
    </DataTable>
    <Pagination
      bind:page
      bind:pageSize
      totalItems={total}
      pageSizes={[5, 10]}
    />
  </div>
</Stack>

<Modal
  bind:open={asking}
  size="sm"
  modalHeading="Approve {count} orders?"
  primaryButtonText="Approve"
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (asking = false)}
  on:submit={handleApprove}
>
  {#if selection.mode === "all"}
    <p>
      These are all orders with this status{selection.except.length > 0
        ? `, except ${selection.except.length} you cleared`
        : ""}. Most of them are on other pages.
    </p>
  {:else}
    <p>Suppliers get a confirmation by email.</p>
  {/if}
</Modal>
