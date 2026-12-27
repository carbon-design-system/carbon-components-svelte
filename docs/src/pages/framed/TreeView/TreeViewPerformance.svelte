<script>
  import {
    Button,
    ButtonSet,
    ContentSwitcher,
    Stack,
    Switch,
    TreeView,
  } from "carbon-components-svelte";
  import { onMount, tick } from "svelte";

  let treeview = null;
  let performanceInfo = {
    generate: 0,
    expandAll: 0,
    collapseAll: 0,
    showNode: 0,
  };

  function generateLargeTree() {
    const nodes = [];
    let idCounter = 0;

    for (let i = 0; i < 10; i++) {
      const categoryNodes = [];

      for (let j = 0; j < 10; j++) {
        const subcategoryNodes = [];

        for (let k = 0; k < 10; k++) {
          subcategoryNodes.push({
            id: idCounter++,
            text: `Employee ${i + 1}-${j + 1}-${k + 1}`,
          });
        }

        categoryNodes.push({
          id: idCounter++,
          text: `Team ${i + 1}-${j + 1}`,
          nodes: subcategoryNodes,
        });
      }

      nodes.push({
        id: idCounter++,
        text: `Business Unit ${i + 1}`,
        nodes: categoryNodes,
      });
    }

    return { nodes, count: idCounter };
  }

  function generateDeepTree() {
    let idCounter = 0;

    function createNestedNode(depth, maxDepth) {
      const node = {
        id: idCounter++,
        text: `Approval Step ${depth + 1}`,
      };

      if (depth < maxDepth) {
        node.nodes = [createNestedNode(depth + 1, maxDepth)];
      }

      return node;
    }

    const rootNode = createNestedNode(0, 100);
    return { nodes: [rootNode], count: idCounter };
  }

  const genStart = performance.now();
  let { nodes, count: nodeCount } = generateLargeTree();
  let selectedIndex = 0;

  $: hasTiming =
    performanceInfo.generate > 0 ||
    performanceInfo.expandAll > 0 ||
    performanceInfo.collapseAll > 0 ||
    performanceInfo.showNode > 0;

  onMount(async () => {
    await tick();
    performanceInfo.generate = performance.now() - genStart;
  });

  async function handleTreeSwitch(event) {
    selectedIndex = event.detail;

    performanceInfo = {
      generate: 0,
      expandAll: 0,
      collapseAll: 0,
      showNode: 0,
    };

    const start = performance.now();
    ({ nodes, count: nodeCount } =
      selectedIndex === 0 ? generateLargeTree() : generateDeepTree());

    await tick();
    performanceInfo.generate = performance.now() - start;
  }

  function handleExpandAll() {
    const start = performance.now();
    treeview?.expandAll();
    performanceInfo.expandAll = performance.now() - start;
  }

  function handleCollapseAll() {
    const start = performance.now();
    treeview?.collapseAll();
    performanceInfo.collapseAll = performance.now() - start;
  }

  function handleShowNode() {
    const start = performance.now();
    treeview?.showNode(selectedIndex === 0 ? 999 : nodeCount - 1);
    performanceInfo.showNode = performance.now() - start;
  }
</script>

<Stack gap={6}>
  <ContentSwitcher {selectedIndex} on:change={handleTreeSwitch}>
    <Switch text="Large Tree (1000+ nodes)" />
    <Switch text="Deep Tree (100 levels)" />
  </ContentSwitcher>

  <ButtonSet>
    <Button on:click={handleExpandAll}>Expand All</Button>
    <Button on:click={handleCollapseAll}>Collapse All</Button>
    <Button on:click={handleShowNode}>Show Deep Node</Button>
  </ButtonSet>

  {#if hasTiming}
    <Stack gap={2}>
      {#if performanceInfo.generate > 0}
        <div>
          Tree Generation: {performanceInfo.generate.toFixed(4)}ms ({nodeCount.toLocaleString()}
          nodes)
        </div>
      {/if}
      {#if performanceInfo.expandAll > 0}
        <div>Expand All: {performanceInfo.expandAll.toFixed(4)}ms</div>
      {/if}
      {#if performanceInfo.collapseAll > 0}
        <div>Collapse All: {performanceInfo.collapseAll.toFixed(4)}ms</div>
      {/if}
      {#if performanceInfo.showNode > 0}
        <div>Show Node: {performanceInfo.showNode.toFixed(4)}ms</div>
      {/if}
    </Stack>
  {/if}
  <div>
    <TreeView
      bind:this={treeview}
      labelText={selectedIndex === 0
        ? "Large Tree (1000+ nodes)"
        : "Deep Tree (100 levels)"}
      {nodes}
    />
  </div>
</Stack>
