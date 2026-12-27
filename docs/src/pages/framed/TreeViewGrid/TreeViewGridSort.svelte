<script>
  import { TreeViewGrid } from "carbon-components-svelte";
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
  ];
</script>

<TreeViewGrid
  labelText="Object storage"
  size="short"
  sortable
  sortKey="size"
  sortDirection="descending"
  {headers}
  {nodes}
  expandedIds={["statements", "q3"]}
/>
