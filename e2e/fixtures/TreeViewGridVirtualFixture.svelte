<script lang="ts">
  import { TreeViewGrid } from "carbon-components-svelte";

  // 20 projects with 100 folders of 9 files each: 20,020 open rows with
  // `?all`, and 2,020 without.
  const params = new URLSearchParams(location.search);
  const size = params.has("short") ? "short" : undefined;

  const nodes = Array.from({ length: 20 }, (_, p) => ({
    id: `p${p}`,
    text: `Project ${p}`,
    files: 900,
    nodes: Array.from({ length: 100 }, (_, f) => ({
      id: `p${p}-f${f}`,
      text:
        f === 1
          ? `Folder ${f} with a name that is longer than its column and has to be cut`
          : `Folder ${f}`,
      files: 9,
      nodes: Array.from({ length: 9 }, (_, i) => ({
        id: `p${p}-f${f}-${i}`,
        text: `File ${i}`,
        files: 1,
      })),
    })),
  }));

  let expandedIds = nodes.flatMap((project) => [
    project.id,
    ...(params.has("all") ? project.nodes.map((folder) => folder.id) : []),
  ]);
  let selectedIds: string[] = [];
</script>

<TreeViewGrid
  labelText="Files"
  virtualize
  multiselect
  zebra={params.has("zebra")}
  {size}
  headers={[
    { key: "text", value: "Name", width: "20rem" },
    { key: "files", value: "Files", columnAlign: "end" },
  ]}
  {nodes}
  bind:expandedIds
  bind:selectedIds
/>
<output data-testid="selected">{selectedIds.length}</output>
