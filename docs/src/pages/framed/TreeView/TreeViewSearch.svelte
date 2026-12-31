<script>
  import {
    announce,
    Search,
    SearchMatches,
    Stack,
    TreeView,
  } from "carbon-components-svelte";

  const services = [
    "accounts",
    "billing",
    "catalog",
    "fraud-check",
    "ledger",
    "notifications",
    "orders",
    "payments",
    "reports",
    "São Paulo",
  ];
  const nodes = services.map((service) => ({
    id: service,
    text: service,
    nodes: ["production", "staging"].map((stage) => ({
      id: `${service}/${stage}`,
      text: stage,
      nodes: ["config-map", "gateway", "secrets", "service"].map((name) => ({
        id: `${service}/${stage}/${name}`,
        text: `${name}.yaml`,
        service,
      })),
    })),
  }));

  let treeView;
  let field;
  let searchText = "";
  let currentMatchId;
  let matchIds = [];

  $: position = matchIds.indexOf(currentMatchId) + 1;
  // Screen readers hear the match as well as the count, once typing pauses.
  $: if (position) {
    const { text, service } = treeView.getNode(currentMatchId);
    announce(service ? `${text}, in ${service}` : text, {
      channel: "search",
      debounce: 300,
    });
  }

  function handleKeydown(event) {
    if (event.key !== "ArrowDown" || !position) return;
    event.preventDefault();
    treeView.showNode(currentMatchId, { select: false });
  }
</script>

<Stack gap={5}>
  <div class="search">
    <Search
      size="sm"
      labelText="Search resources"
      placeholder="Search by name"
      bind:ref={field}
      bind:value={searchText}
      on:keydown={handleKeydown}
    />
    <SearchMatches
      size="sm"
      {field}
      count={searchText.trim() ? matchIds.length : undefined}
      {position}
      on:previous={() => treeView.previousMatch()}
      on:next={() => treeView.nextMatch()}
    />
  </div>
  <div>
    <TreeView
      bind:this={treeView}
      bind:currentMatchId
      bind:matchIds
      labelText="Resources"
      {nodes}
      {searchText}
      virtualize={{ containerHeight: 384 }}
      on:keydown={(event) => {
        if (event.key === "Escape" && searchText) field.focus();
      }}
    />
  </div>
</Stack>

<style>
  .search {
    display: flex;
  }
</style>
