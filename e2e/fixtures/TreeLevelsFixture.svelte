<script lang="ts">
  import { TreeView } from "carbon-components-svelte";
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";

  const params = new URLSearchParams(location.search);

  /** Twelve levels, for the menu of the levels above. */
  function nest(level: number): TreeNode<string> {
    const text = level === 12 ? "settlement.log" : `region-${level}`;
    return level === 12
      ? { id: "deep", text }
      : { id: `region-${level}`, text, nodes: [nest(level + 1)] };
  }

  const nodes = [
    {
      id: "accounts",
      text: "accounts",
      nodes: [
        {
          id: "payments",
          text: "payments-core",
          badge: 3,
          badgeDescription: "3 items",
          nodes: [
            { id: "schedule", text: "settlement-schedule-frankfurt.yaml" },
            { id: "secrets", text: "secrets.yaml", badge: "2h" },
            { id: "docs", text: "Runbook", href: "#runbook" },
          ],
        },
        { id: "config", text: "config-map.yaml", badge: "3d" },
        { id: "locked", text: "legacy.yaml", disabled: true },
        { id: "empty", text: "archive", nodes: [] },
        { id: "remote", text: "remote", hasChildren: true },
      ],
    },
    nest(2),
    ...Array.from({ length: 20 }, (_, index) => ({
      id: `team-${index}`,
      text: `team-${index}`,
      nodes: [{ id: `leaf-${index}`, text: `leaf-${index}` }],
    })),
  ];

  let treeView: TreeView;
  let activeId: string = params.get("active") ?? "";
  let expandedIds: string[] = [];
  let levelId: string | null | undefined;
  let events: string[] = [];
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <TreeView
    bind:this={treeView}
    labelText="Resources"
    {nodes}
    levelsBelow="md"
    virtualize={params.has("virtual") ? true : undefined}
    bind:activeId
    bind:expandedIds
    bind:levelId
    on:level={({ detail }) => (events = [...events, `level ${detail.id}`])}
    on:select={({ detail }) => (events = [...events, `select ${detail.id}`])}
    on:toggle={({ detail }) =>
      (events = [...events, `toggle ${detail.id} ${detail.expanded}`])}
  />
  <p data-testid="events">{events.join(", ")}</p>
  <p data-testid="expanded">{expandedIds.join(", ")}</p>
  <button type="button" on:click={() => treeView.showNode("secrets")}>
    Show secrets
  </button>
  <button type="button" on:click={() => (levelId = null)}>To the top</button>
</main>
