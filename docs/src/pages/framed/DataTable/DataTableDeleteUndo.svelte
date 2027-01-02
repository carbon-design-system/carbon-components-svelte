<script>
  import {
    announce,
    Button,
    DataTable,
    matchesShortcut,
    NotificationQueue,
    OverflowMenu,
    OverflowMenuItem,
    putRowsBack,
    takeRows,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
    { key: "menu", value: "Actions", empty: true, columnMenu: true },
  ];
  const suppliers = ["Northwind Cabling", "Halden Power", "Orbis Networks"];

  let rows = Array.from({ length: 6 }, (_, i) => ({
    id: `PO-${48201 + i}`,
    supplier: suppliers[i % 3],
    status: i % 2 ? "Draft" : "Waiting",
  }));
  let selectedRowIds = [];

  /** @type {any} */
  let queue;
  /** @type {HTMLElement} */
  let table;
  /** @type {HTMLButtonElement | null} */
  let newOrder = null;
  // The newest delete is last.
  let deletes = [];

  // Simulate a request that fails for one order.
  function sendDelete(ids) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (ids.includes("PO-48203")) {
          reject(new Error("The supplier has already shipped it."));
        } else {
          resolve(undefined);
        }
      }, 600);
    });
  }

  const nameOf = (ids) => (ids.length === 1 ? ids[0] : `${ids.length} orders`);

  function focusRow(id, bulk) {
    table
      .querySelector(`[data-row="${id}"] ${bulk ? "input" : "button"}`)
      ?.focus();
  }

  async function remove(ids, bulk = false) {
    const index = rows.findIndex((row) => ids.includes(row.id));
    await fadeOut(ids);
    const { left, removed } = takeRows(rows, ids);
    const entry = {
      ids,
      bulk,
      removed,
      checked: selectedRowIds.filter((id) => ids.includes(id)),
    };
    deletes = [...deletes, entry];
    selectedRowIds = selectedRowIds.filter((id) => !ids.includes(id));
    await moveRows(left, ids);

    const next = rows[Math.min(index, rows.length - 1)];
    if (next) focusRow(next.id, bulk);
    else newOrder?.focus();

    // One toast at a time, for the newest delete.
    queue.remove("deleted");
    queue.add({
      id: "deleted",
      kind: "info",
      title: `${nameOf(ids)} deleted`,
      action: { label: "Undo", onClick: () => undo(entry) },
    });

    try {
      await sendDelete(ids);
    } catch (error) {
      // The table may have left the page by now.
      if (!table || !deletes.includes(entry)) return;
      await restore(entry);
      queue.add({
        kind: "error",
        role: "alert",
        title: `${nameOf(ids)} not deleted`,
        subtitle: error.message,
      });
    }
  }

  async function restore(entry) {
    if (entry === deletes[deletes.length - 1]) queue.remove("deleted");
    deletes = deletes.filter((other) => other !== entry);
    selectedRowIds = [...selectedRowIds, ...entry.checked];
    await moveRows(putRowsBack(rows, entry.removed), entry.ids);
  }

  async function undo(entry) {
    if (!deletes.includes(entry)) return;
    await restore(entry);
    focusRow(entry.ids[0], entry.bulk);
    announce(`${nameOf(entry.ids)} restored`);
  }

  function handleKeydown(event) {
    if (deletes.length === 0 || !matchesShortcut(event, "mod+z")) return;
    // A text field undoes its own typing.
    if (event.target.closest("input:not([type=checkbox]), textarea")) return;
    event.preventDefault();
    undo(deletes[deletes.length - 1]);
  }

  const reducedMotion = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rowElements = () => [
    .../** @type {NodeListOf<HTMLElement>} */ (
      table.querySelectorAll("tbody tr[data-row]")
    ),
  ];

  function fadeOut(ids) {
    if (reducedMotion()) return;
    return Promise.all(
      rowElements()
        .filter((row) => ids.includes(row.dataset.row))
        .map(
          (row) =>
            row.animate({ opacity: 0 }, { duration: 70, fill: "forwards" })
              .finished,
        ),
    );
  }

  // Slides the rows from their old places. After many rows it doesn't.
  async function moveRows(next, ids) {
    const before = new Map(
      rowElements().map((row) => [row.dataset.row, row.offsetTop]),
    );
    rows = next;
    await tick();
    if (ids.length > 1 || reducedMotion()) return;
    const animations = rowElements().map((row) => {
      const from = before.get(row.dataset.row);
      return row.animate(
        from === undefined
          ? { opacity: [0, 1] }
          : { translate: [`0 ${from - row.offsetTop}px`, "0 0"] },
        { duration: 110, easing: "cubic-bezier(0.2, 0, 0.38, 0.9)" },
      ).finished;
    });
    // Rows on their way up would give the table a scrollbar.
    const scroller = table.querySelector("table").parentElement;
    scroller.style.overflowY = "hidden";
    Promise.allSettled(animations).then(() => {
      scroller.style.overflowY = "";
    });
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<NotificationQueue bind:this={queue} position="bottom-center" />

<div bind:this={table}>
  <DataTable
    batchSelection
    bind:selectedRowIds
    title="Purchase orders"
    emptyText="No orders"
    {headers}
    {rows}
  >
    <Toolbar>
      <ToolbarBatchActions>
        <Button on:click={() => remove(selectedRowIds, true)}>Delete</Button>
      </ToolbarBatchActions>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
        <Button bind:ref={newOrder}>New order</Button>
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="cell" let:row let:cell>
      {#if cell.key === "menu"}
        <OverflowMenu flipped iconDescription="Actions for {row.id}">
          <OverflowMenuItem text="Open" />
          <OverflowMenuItem
            danger
            hasDivider
            text="Delete"
            on:click={() => remove([row.id])}
          />
        </OverflowMenu>
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
</div>
