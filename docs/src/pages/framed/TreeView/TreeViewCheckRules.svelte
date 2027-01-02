<script>
  import { Button, Stack, TreeView } from "carbon-components-svelte";
  import { tick } from "svelte";

  const regions = { frankfurt: "Frankfurt", dallas: "Dallas", tokyo: "Tokyo" };
  const services = ["accounts", "ledger", "payments", "statements"];
  const files = ["autoscaler.yaml", "deployment.yaml", "secrets.yaml"];

  const nodes = Object.entries(regions).map(([region, text]) => ({
    id: region,
    text,
    nodes: services.map((service) => ({
      id: `${region}/${service}`,
      text: service,
      nodes: files.map((file) => ({
        id: `${region}/${service}/${file}`,
        text: file,
      })),
    })),
  }));

  /** @type {Record<string, boolean>} */
  let checkRules = {
    frankfurt: true,
    "frankfurt/accounts/secrets.yaml": false,
    "tokyo/ledger/deployment.yaml": true,
  };
  let checkedCount = { checked: 0, total: 0, known: true };
  let indeterminateIds = [];
  let expandedIds = ["frankfurt", "frankfurt/accounts"];
  let checkedOnly = false;
  let cleared = null;
  let expandedBefore = [];
  let undoButton = null;
  let clearButton = null;

  function toggleCheckedOnly() {
    checkedOnly = !checkedOnly;
    if (checkedOnly) {
      expandedBefore = expandedIds;
      expandedIds = [...new Set([...expandedIds, ...indeterminateIds])];
    } else {
      expandedIds = expandedBefore;
    }
  }

  async function clear() {
    if (checkedOnly) toggleCheckedOnly();
    cleared = { checkRules, checked: checkedCount.checked };
    checkRules = {};
    await tick();
    undoButton?.focus();
  }

  async function undo() {
    ({ checkRules } = cleared);
    cleared = null;
    await tick();
    clearButton?.focus();
  }

  function describe([id, checked]) {
    const [region, ...rest] = id.split("/");
    const name = [regions[region], ...rest].join(" / ");
    if (!checked) return `Without ${name}`;
    return id.endsWith(".yaml")
      ? name
      : `All of ${name}, also files that are added later`;
  }

  $: rules = Object.entries(checkRules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(describe);
</script>

<Stack gap={6}>
  <div class="tree">
    <div class="summary">
      <span role="status">
        {#if cleared}
          {cleared.checked} cleared
        {:else if checkedCount.checked > 0}
          {checkedCount.checked} of {checkedCount.total}
        {:else}
          {checkedCount.total} files
        {/if}
      </span>
      <div>
        {#if cleared}
          <Button
            kind="ghost"
            size="small"
            bind:ref={undoButton}
            on:click={undo}
          >
            Undo
          </Button>
        {:else if checkedCount.checked > 0 || checkedOnly}
          <Button kind="ghost" size="small" on:click={toggleCheckedOnly}>
            {checkedOnly ? "Show all" : "Show checked"}
          </Button>
          <Button
            kind="ghost"
            size="small"
            bind:ref={clearButton}
            on:click={clear}
          >
            Clear
          </Button>
        {/if}
      </div>
    </div>
    <TreeView
      hideLabel
      labelText="Files in this backup"
      selectionMode="checkbox"
      showCheckedCount
      {nodes}
      {checkedOnly}
      bind:checkRules
      bind:checkedCount
      bind:indeterminateIds
      bind:expandedIds
      on:check={() => {
        cleared = null;
      }}
    />
  </div>
  <div>
    <strong>This backup includes</strong>
    {#each rules as rule (rule)}
      <p>{rule}</p>
    {:else}
      <p>Nothing yet</p>
    {/each}
  </div>
</Stack>

<style>
  .tree {
    max-inline-size: 20rem;
    background: var(--cds-layer);
  }

  .summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: 2rem;
    padding-inline-start: 1rem;
    border-block-end: 1px solid var(--cds-border-subtle);
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
  }
</style>
