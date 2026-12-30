<script lang="ts">
  import { NodeEditor } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<NodeEditor>> = {};
  export let hasSlot = false;
  export let onconnect: (event: CustomEvent) => void = () => {};
  export let onremove: (event: CustomEvent) => void = () => {};
  export let onchange: (detail: { type: string }) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};
  export let nodes = [
    { id: "ask", name: "Ask", state: "new", x: 0, y: 96 },
    { id: "budget", name: "In the budget?", state: "new", x: 224, y: 96 },
    { id: "lead", name: "Lead approves", state: "new", x: 448, y: 0 },
    { id: "order", name: "Order", state: "new", x: 448, y: 192 },
  ];
  export let links: Array<{
    from: string;
    to: string;
    when?: string;
    way?: string;
  }> = [
    { from: "ask", to: "budget" },
    { from: "budget", to: "lead", when: "No" },
    { from: "budget", to: "order", when: "Yes" },
  ];
  let selected: {
    nodes: ReadonlyArray<string>;
    links: ReadonlyArray<string>;
  } = { nodes: [], links: [] };
  let editor: NodeEditor;
</script>

{#if hasSlot}
  <NodeEditor {nodes} {links} id="id" source="from" target="to" title="Steps">
    <b slot="node" let:node let:selected={isSelected}
      >{node.row.state}{isSelected ? "!" : ""}</b
    >
  </NodeEditor>
{:else}
  <NodeEditor
    bind:this={editor}
    bind:nodes
    bind:links
    bind:selected
    id="id"
    label="name"
    source="from"
    target="to"
    linkLabel="when"
    title="Steps"
    {...options}
    on:connect={onconnect}
    on:remove={onremove}
    on:change={(event) => onchange(event.detail)}
    on:select={(event) => onselect(event.detail)}
  />
{/if}
<button
  type="button"
  on:click={() => {
    nodes = nodes.map((node) => ({ ...node, state: "done" }));
  }}>Finish</button
>
<button
  type="button"
  on:click={() =>
    editor.add({
      nodes: [{ id: "bids", name: "Bids", state: "new" }],
      links: [{ from: "lead", to: "bids" }],
    })}>Add</button
>
<span data-testid="places"
  >{nodes.map(({ id, x, y }) => `${id} ${x},${y}`).join(" ")}</span
>
<span data-testid="states">{nodes.map(({ state }) => state).join(" ")}</span>
<span data-testid="links"
  >{links.map(({ from, to }) => `${from}->${to}`).join(" ")}</span
>
<span data-testid="selected"
  >{[...selected.nodes, ...selected.links].join(" ")}</span
>
