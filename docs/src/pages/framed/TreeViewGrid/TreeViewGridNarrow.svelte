<script>
  import {
    Breakpoint,
    Button,
    Dropdown,
    OverflowMenu,
    OverflowMenuItem,
    sharedStart,
    Stack,
    TreeViewGrid,
    Truncate,
  } from "carbon-components-svelte";
  import ArrowDown from "carbon-icons-svelte/lib/ArrowDown.svelte";
  import ArrowUp from "carbon-icons-svelte/lib/ArrowUp.svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";
  import Folder from "carbon-icons-svelte/lib/Folder.svelte";

  function file(id, text, size, changed) {
    return { id, text, icon: Document, size, changed };
  }

  // A folder adds up its files and takes the newest date.
  function folder(id, text, children) {
    return {
      id,
      text,
      icon: Folder,
      size: children.reduce((sum, child) => sum + child.size, 0),
      changed: children
        .map((child) => child.changed)
        .sort()
        .at(-1),
      nodes: children,
    };
  }

  const nodes = [
    folder("statements", "statements-archive", [
      folder("q3", "2026-q3", [
        file("july", "statements-july.parquet", 41_200, "2026-08-02"),
        file("august", "statements-august.parquet", 43_800, "2026-09-02"),
        file("september", "statements-september.parquet", 40_600, "2026-10-02"),
      ]),
      folder("q4", "2026-q4", [
        file("october", "statements-october.parquet", 44_100, "2026-11-02"),
        file("november", "statements-november.parquet", 45_700, "2026-12-02"),
      ]),
    ]),
    folder("fraud", "fraud-models", [
      file("v12", "card-transactions-v12.onnx", 2_400, "2026-12-18"),
      file("v11", "card-transactions-v11.onnx", 2_300, "2026-10-07"),
    ]),
    folder("rates", "exchange-rates", [
      file("daily", "daily-rates-2026.csv", 14.6, "2026-12-22"),
    ]),
  ];

  /** @param {number} mb */
  const formatSize = (mb) =>
    mb < 1000 ? `${mb} MB` : `${(mb / 1000).toFixed(1)} GB`;

  const day = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  /** @param {string} date */
  const formatDate = (date) => day.format(new Date(date));

  /** @type {import("carbon-components-svelte/src/TreeViewGrid/TreeViewGrid.svelte").TreeViewGridHeader[]} */
  const headers = [
    { key: "text", value: "Name", minWidth: "20rem" },
    {
      key: "size",
      value: "Size",
      width: "8rem",
      columnAlign: "end",
      display: formatSize,
    },
    { key: "changed", value: "Changed", width: "9rem", display: formatDate },
    {
      key: "actions",
      value: "Actions",
      width: "3rem",
      empty: true,
      columnMenu: true,
    },
  ];

  /** Where each name begins to differ from the others in its folder. */
  const starts = new Map();
  function collectStarts(list) {
    const start = sharedStart(list.map((node) => node.text));
    for (const node of list) {
      starts.set(node.id, start(node.text));
      if (node.nodes) collectStarts(node.nodes);
    }
  }
  collectStarts(nodes);

  let breakpoint;
  let activeId = "";
  /** @type {string | null} */
  let sortKey = "size";
  /** @type {"none" | "ascending" | "descending"} */
  let sortDirection = "descending";

  $: phone = breakpoint === "sm";
  $: shownKey = sortKey && sortKey !== "text" ? sortKey : "size";
  $: shown = headers.find((header) => header.key === shownKey);
  $: columns = headers.map((header) => {
    if (header.key === "text") {
      return { ...header, minWidth: phone ? "0px" : header.minWidth };
    }
    return { ...header, columnHidden: phone && !header.empty };
  });
  $: descending = sortDirection === "descending";
</script>

<Breakpoint bind:size={breakpoint} />

{#if phone}
  <Stack orientation="horizontal" gap={3}>
    <Dropdown
      type="inline"
      labelText="Sort by"
      items={headers
        .slice(0, 3)
        .map((header) => ({ id: header.key, text: header.value }))}
      selectedId={sortKey ?? "text"}
      on:select={({ detail }) => {
        sortKey = detail.selectedId;
        sortDirection = sortKey === "text" ? "ascending" : "descending";
      }}
    />
    <Button
      kind="ghost"
      size="field"
      icon={descending ? ArrowDown : ArrowUp}
      iconDescription={descending ? "Descending" : "Ascending"}
      tooltipPosition="left"
      on:click={() => {
        sortKey = sortKey ?? "text";
        sortDirection = descending ? "ascending" : "descending";
      }}
    />
  </Stack>
{/if}

<TreeViewGrid
  labelText="Object storage"
  hideLabel
  hideHeader={phone}
  sortable
  headers={columns}
  {nodes}
  expandedIds={["statements", "q3"]}
  bind:activeId
  bind:sortKey
  bind:sortDirection
>
  <svelte:fragment slot="cell" let:node let:cell>
    {#if cell.key === "actions"}
      <OverflowMenu
        size={phone ? "xl" : undefined}
        flipped
        iconDescription="Actions for {node.text}"
      >
        <OverflowMenuItem text="Move to" />
        <OverflowMenuItem text="Back up now" />
        <OverflowMenuItem text="Delete" danger hasDivider />
      </OverflowMenu>
    {:else if phone}
      <Stack gap={0}>
        {#if node.id === activeId}
          <bdi>{node.text}</bdi>
        {:else}
          <Truncate tag="span" clamp="middle" clampFrom={starts.get(node.id)}
            >{node.text}</Truncate
          >
        {/if}
        <small><bdi>{shown?.display?.(node[shownKey], node)}</bdi></small>
      </Stack>
    {:else}
      <bdi>{cell.display ? cell.display(cell.value, node) : cell.value}</bdi>
    {/if}
  </svelte:fragment>
</TreeViewGrid>

<style>
  small {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1.33333;
  }
</style>
