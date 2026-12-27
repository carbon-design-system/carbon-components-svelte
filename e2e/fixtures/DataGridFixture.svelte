<script>
  import {
    applyDataGridChange,
    applyDataGridPaste,
    Checkbox,
    createRowSource,
    DataGrid,
    DataGridSummary,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const rowCount = Number(params.get("rows") ?? 40);
  const columnCount = Number(params.get("columns") ?? 12);
  const frozenRows = Number(params.get("frozenRows") ?? 0);
  const frozenColumns = Number(params.get("frozenColumns") ?? 0);
  const size = params.get("size") ?? "short";
  const height = Number(params.get("height") ?? 320);
  // A link in column 1 of every row and a checkbox in column 3, through the
  // `cell` slot.
  const controls = params.get("controls") === "1";

  // Every column but the first takes typing, all but column 1 a number.
  const edit = params.get("edit") === "1";
  const footer = params.get("footer") === "1";
  // Rows arrive a page at a time, `source` milliseconds after a request.
  const latency = params.get("source");
  const requests = [];
  window.requests = requests;
  const source = createRowSource(
    ({ start, end }) => {
      requests.push(start);
      return new Promise((resolve) => {
        setTimeout(
          () =>
            resolve(
              Array.from({ length: end - start }, (_, i) => makeRow(start + i)),
            ),
          Number(latency ?? 0),
        );
      });
    },
    { total: rowCount },
  );
  $: if (latency) rows = $source.rows;

  const summary = params.get("summary") === "1";
  const resizable = params.get("resize") === "1";
  const sortable = params.get("sort") === "1";
  // Every three columns after the first share a heading.
  const groups = params.get("groups") === "1";
  // The last column takes the rest of the width.
  const grow = params.get("grow") === "1";
  // A `format` that needs its row.
  const format =
    params.get("format") === "1"
      ? (value, row) => (row.c0 ? String(value) : "")
      : undefined;

  const dir = params.get("dir");
  if (dir) document.documentElement.dir = dir;
  if (params.get("theme") === "g100") {
    document.documentElement.classList.add("bx--g100");
  }

  const columns = Array.from({ length: columnCount }, (_, c) => ({
    key: `c${c}`,
    title: c === 0 ? "Item" : `Column ${c}`,
    width: c === 0 ? 160 : 120 + (c % 3) * 20,
    columnAlign: c === 0 ? "start" : "end",
    grow: grow && c === columnCount - 1,
    format,
    editable: edit && c > 0,
    sortable,
    group: groups && c > 0 ? `Group ${Math.ceil(c / 3)}` : undefined,
    parse:
      c > 1
        ? (text) => (text ? Number(text.replaceAll(",", "")) : null)
        : undefined,
  }));

  function makeRow(r) {
    const row = {};
    for (let c = 0; c < columnCount; c++) {
      row[`c${c}`] = c === 0 ? `Item ${r + 1}` : r * 100 + c;
    }
    return row;
  }

  let rows = latency
    ? []
    : Array.from({ length: rowCount }, (_, r) => makeRow(r));

  // Fields a spreadsheet has to quote.
  if (!latency && rowCount > 3 && columnCount > 3) {
    rows[1].c1 = 'He said "hi"';
    rows[1].c2 = "two\nlines";
    rows[2].c1 = "a\tb";
    // Values that read differently reversed.
    rows[3].c1 = "-4.2";
    rows[3].c2 = "3 / 4";
    rows[4].c1 = "A value far too long for its column";
    rows[5].c1 = "";
    // Too long for its cell.
    rows[6].c3 = 128456789012;
  }

  $: footerRow = footer
    ? {
        c0: "Total",
        ...Object.fromEntries(
          columns
            .slice(2)
            .map(({ key }) => [
              key,
              rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0),
            ]),
        ),
      }
    : undefined;

  function handleChange(event) {
    const { type, changes, refused } = event.detail;
    pasteLog = JSON.stringify({ type, cells: changes.length, refused });
    rows = applyDataGridChange(rows, event.detail);
  }

  let activeCell = { row: 0, column: 0 };
  let selection = null;
  let pasteLog = "";
  let cancelPaste = false;

  function handlePaste(event) {
    const { matrix, range, truncated } = event.detail;
    pasteLog = JSON.stringify({ matrix, range, truncated });
    if (edit) return;
    if (cancelPaste) {
      event.preventDefault();
      return;
    }
    // The grid never edits a row: the consumer writes the values.
    rows = applyDataGridPaste(rows, columns, event.detail);
  }
</script>

<div style="padding: 1rem;">
  <label>
    <input
      type="checkbox"
      data-testid="cancel-paste"
      bind:checked={cancelPaste}
    />
    Cancel paste
  </label>
  <button type="button" data-testid="before">Before</button>
  {#if controls}
    <DataGrid
      {columns}
      {rows}
      {frozenRows}
      {frozenColumns}
      {size}
      maxHeight={height}
      labelText="Sales"
      data-testid="grid"
      bind:activeCell
      bind:selection
      on:paste={handlePaste}
    >
      <svelte:fragment slot="cell" let:value let:columnIndex let:rowIndex>
        {#if columnIndex === 1}
          <a href="#row-{rowIndex}">Open {value}</a>
        {:else if columnIndex === 3}
          <Checkbox hideLabel labelText="Approve row {rowIndex}" />
        {:else}
          {value}
        {/if}
      </svelte:fragment>
    </DataGrid>
  {:else}
    <DataGrid
      {columns}
      {rows}
      {frozenRows}
      {frozenColumns}
      {size}
      maxHeight={height}
      labelText="Sales"
      data-testid="grid"
      bind:activeCell
      bind:selection
      {footerRow}
      {resizable}
      totalRows={latency ? $source.total : undefined}
      on:rows:request={({ detail }) => source.request(detail)}
      on:paste={handlePaste}
      on:change={handleChange}
    />
    {#if summary}
      <DataGridSummary {columns} {rows} {selection} />
    {/if}
  {/if}
  <button type="button" data-testid="after">After</button>
  <pre data-testid="state" style="white-space: pre-wrap;">{JSON.stringify({
      activeCell,
      selection,
    })}</pre>
  <pre data-testid="paste-log">{pasteLog}</pre>
</div>
