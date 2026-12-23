<script>
  import {
    announce,
    Button,
    Search,
    Stack,
    Text,
    TreeView,
  } from "carbon-components-svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import ChevronUp from "carbon-icons-svelte/lib/ChevronUp.svelte";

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
  $: found = position ? `${position} of ${matchIds.length}` : "No matches";
  $: status = searchText.trim() ? found : "";
  // A screen reader hears it once typing pauses, with the match it is at.
  $: if (status) {
    const { text, service } = treeView.getNode(currentMatchId) ?? {};
    announce(
      [status, text, service && `in ${service}`].filter(Boolean).join(", "),
      {
        channel: "search",
        debounce: 300,
      },
    );
  }

  function handleKeydown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) treeView.previousMatch();
      else treeView.nextMatch();
    } else if (event.key === "ArrowDown" && position) {
      event.preventDefault();
      treeView.showNode(currentMatchId, { select: false });
    }
  }
</script>

<Stack gap={5}>
  <Search
    size="sm"
    labelText="Search resources"
    placeholder="Search by name"
    bind:ref={field}
    bind:value={searchText}
    on:keydown={handleKeydown}
  />
  <Stack orientation="horizontal" gap={3} align="center">
    <Button
      kind="ghost"
      size="small"
      icon={ChevronUp}
      iconDescription="Previous match"
      disabled={!position}
      on:click={() => treeView.previousMatch()}
    />
    <Button
      kind="ghost"
      size="small"
      icon={ChevronDown}
      iconDescription="Next match"
      disabled={!position}
      on:click={() => treeView.nextMatch()}
    />
    <Text type="body-compact-01">{status}</Text>
  </Stack>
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
