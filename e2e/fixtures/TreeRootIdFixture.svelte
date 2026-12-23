<script lang="ts">
  import {
    announce,
    Breadcrumb,
    BreadcrumbItem,
    Button,
    Stack,
    TreeView,
  } from "carbon-components-svelte";

  type Node = { id: string; text: string; nodes?: Node[] };

  const params = new URLSearchParams(location.search);
  const virtualize = params.get("mode") === "virtual" ? true : undefined;

  const nodes: Node[] = [
    {
      id: "eu",
      text: "eu-central",
      nodes: [
        {
          id: "production",
          text: "Production",
          nodes: [
            {
              id: "payments",
              text: "payments",
              nodes: [
                {
                  id: "settlement",
                  text: "settlement-worker",
                  nodes: [
                    { id: "pod-1", text: "settlement-worker-7f9c5d-x2x9q" },
                    { id: "pod-2", text: "settlement-worker-7f9c5d-k8r4m" },
                  ],
                },
                { id: "ledger", text: "ledger-reconciliation" },
              ],
            },
          ],
        },
      ],
    },
    { id: "us", text: "us-east" },
  ];

  let treeView: TreeView;
  let rootId: string | null = null;
  let activeId = "settlement";

  function pathTo(id: string | null, siblings = nodes): Node[] {
    for (const node of siblings) {
      if (node.id === id) return [node];
      const path = pathTo(id, node.nodes ?? []);
      if (path.length > 0) return [node, ...path];
    }
    return [];
  }

  function show(id: string | null) {
    const target = id ?? rootId;
    rootId = id;
    if (target) treeView.showNode(target, { select: false });
    announce(
      id === null
        ? "The whole tree is shown"
        : `Only ${treeView.getNode(id)?.text} is shown`,
    );
  }

  $: path = pathTo(rootId);
  $: active = pathTo(activeId).at(-1);
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style:width="16rem"
  style="box-sizing: border-box; padding-block-start: 1rem"
>
  <Stack gap={5}>
    {#if rootId === null}
      <Button
        size="small"
        kind="tertiary"
        disabled={!active?.nodes}
        on:click={() => show(activeId)}
      >
        Show only this branch
      </Button>
    {:else}
      <Breadcrumb
        overflow="menu"
        labelText="Path to the branch"
        noTrailingSlash
      >
        <BreadcrumbItem
          href="#all"
          on:click={(event) => {
            event.preventDefault();
            show(null);
          }}
        >
          All
        </BreadcrumbItem>
        {#each path as node, i (node.id)}
          <BreadcrumbItem
            href="#{node.id}"
            isCurrentPage={i === path.length - 1}
            on:click={(event) => {
              event.preventDefault();
              show(node.id);
            }}
          >
            {node.text}
          </BreadcrumbItem>
        {/each}
      </Breadcrumb>
    {/if}
    <TreeView
      bind:this={treeView}
      labelText="Clusters"
      {nodes}
      {virtualize}
      bind:rootId
      bind:activeId
      expandedIds={["eu", "production", "payments", "settlement"]}
    />
  </Stack>
</main>
