<script>
  import {
    DataTable,
    DescriptionList,
    DescriptionListItem,
    Link,
    ListDetail,
    Pagination,
    Stack,
  } from "carbon-components-svelte";

  const suppliers = ["Hafenlogistik Nord", "Alpine Paper", "Brücke & Sohn"];
  const rows = Array.from({ length: 24 }, (_, index) => ({
    id: `PO-${7240 - index}`,
    supplier: suppliers[index % suppliers.length],
    amount: 1840 + ((index * 737) % 5200),
  }));

  /** @type {Intl.NumberFormatOptions} */
  const format = {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  };

  let selectedId = "";
  let ids = [];
  let page = 1;
  let pageSize = 5;

  $: order = rows.find(({ id }) => id === selectedId);
</script>

<ListDetail
  {ids}
  bind:selectedId
  listText="Orders"
  detailText={selectedId}
  on:open={({ detail }) => {
    page = Math.floor(ids.indexOf(detail.id) / pageSize) + 1;
  }}
>
  <svelte:fragment slot="list" let:open>
    <DataTable
      sortable
      locale="en-US"
      headers={[
        { key: "id", value: "Order" },
        { key: "supplier", value: "Supplier" },
        { key: "amount", value: "Amount", kind: "number", format },
      ]}
      {rows}
      {page}
      {pageSize}
      highlightedRowIds={[selectedId]}
      bind:displayedRowIds={ids}
    >
      <svelte:fragment slot="cell" let:row let:cell let:text>
        {#if cell.key === "id"}
          <Link
            href="#{row.id}"
            data-list-detail-id={row.id}
            aria-current={row.id === selectedId ? "true" : undefined}
            on:click={(event) => {
              // Leave a click that opens a new tab to the browser.
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              open(row.id);
            }}
          >
            {cell.value}
          </Link>
        {:else}
          {text}
        {/if}
      </svelte:fragment>
    </DataTable>
    <Pagination
      totalItems={ids.length}
      pageSizes={[5, 10]}
      bind:page
      bind:pageSize
    />
  </svelte:fragment>
  <svelte:fragment slot="detail">
    {#if order}
      <Stack gap={6}>
        <h3>{order.id}</h3>
        <DescriptionList>
          <DescriptionListItem term="Supplier">
            {order.supplier}
          </DescriptionListItem>
          <DescriptionListItem term="Amount">
            {order.amount.toLocaleString("en-US", format)}
          </DescriptionListItem>
        </DescriptionList>
      </Stack>
    {/if}
  </svelte:fragment>
</ListDetail>
