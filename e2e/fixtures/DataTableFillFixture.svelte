<script lang="ts">
  import {
    Button,
    DataTable,
    Pagination,
    Splitter,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const parent = params.get("parent") ?? "pane";
  const count = Number(params.get("rows") ?? 2000);
  const headers = [
    { key: "id", value: "Payment" },
    { key: "bank", value: "Bank" },
    { key: "amount", value: "Amount" },
  ] as const;
  const banks = ["Northreach", "Lakeland", "Southshore"];
  const rows = Array.from({ length: count }, (_, i) => ({
    id: `PO-${48_000 + i}`,
    bank: banks[i % 3],
    amount: `${(i * 37) % 900}.00`,
  }));
  const table = {
    fill: !params.has("off"),
    virtualize: params.has("all") ? undefined : true,
    stickyHeader: params.has("sticky"),
    size: "short",
    title: "Payments",
    headers,
    rows,
  } as const;
  // Such as `37rem`.
  const high = params.get("high") ?? undefined;
  let banner = false;
</script>

<div class="page">
  <Button size="small" on:click={() => (banner = !banner)}>Banner</Button>
  {#if parent === "splitter"}
    <div class="pane" data-testid="pane">
      <Splitter
        orientation="vertical"
        size={60}
        min={0}
        separatorLabel="Resize"
      >
        <DataTable slot="start" {...table} />
        <p slot="end">Details</p>
      </Splitter>
    </div>
  {:else}
    <div
      class="pane"
      class:auto={parent === "auto"}
      class:closed={parent === "closed"}
      style:block-size={high}
      data-testid="pane"
    >
      {#if banner}
        <p class="banner">Two banks are late today.</p>
      {/if}
      <DataTable {...table}>
        <Toolbar size="sm">
          <ToolbarContent><ToolbarSearch persistent /></ToolbarContent>
        </Toolbar>
      </DataTable>
      {#if parent === "pagination"}
        <Pagination totalItems={count} pageSizes={[10, 50]} />
      {/if}
    </div>
  {/if}
</div>

<style>
  .page {
    max-inline-size: 40rem;
  }

  .pane {
    display: flex;
    flex-direction: column;
    block-size: 25rem;
  }

  .pane.auto {
    block-size: auto;
  }

  .pane.closed {
    block-size: 0;
    overflow: hidden;
  }

  .banner {
    flex: none;
    padding: 1rem;
    background: var(--cds-layer);
  }
</style>
