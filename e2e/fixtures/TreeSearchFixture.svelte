<script lang="ts">
  import { Search, TreeView } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const isVirtual = params.get("mode") === "virtual";

  const nodes = Array.from({ length: 30 }, (_, index) => ({
    id: `service-${index}`,
    text: `service-${index}`,
    nodes: [
      { id: `map-${index}`, text: "config-map.yaml" },
      { id: `gateway-${index}`, text: "gateway.yaml" },
      {
        id: `long-${index}`,
        text: `payments-settlement-reconciliation-worker-7f9${index}`,
      },
    ],
  }));

  let searchText = params.get("q") ?? "";
  let expandedIds = ["service-1"];
  let treeView: { nextMatch: () => void };
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: 18rem; padding: 1rem"
>
  <Search size="sm" labelText="Search" bind:value={searchText} />
  <div
    data-testid="scroller"
    style={isVirtual ? undefined : "height: 320px; overflow-y: auto"}
  >
    <TreeView
      bind:this={treeView}
      hideLabel
      labelText="Resources"
      {nodes}
      {searchText}
      bind:expandedIds
      size={params.has("compact") ? "compact" : "default"}
      virtualize={isVirtual ? { containerHeight: 320 } : undefined}
    />
  </div>
  <button type="button" on:click={() => treeView.nextMatch()}>Next</button>
</main>
