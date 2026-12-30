<script lang="ts">
  import { GraphCanvas } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  export let options: Partial<ComponentProps<GraphCanvas>> = {};
  export let hasSlot = false;
  export let onhover: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};
  export let ontransform: (detail: unknown) => void = () => {};

  const nodes = [
    { id: "shop", name: "Web shop", team: "Sales" },
    { id: "orders", name: "Orders", team: "Sales" },
    { id: "plan", name: "Plan", team: "Operations" },
    { id: "line", name: "Line control", team: "Operations" },
    { id: "credit", name: "Credit check", team: "Finance" },
  ];
  const links = [
    { from: "shop", to: "orders" },
    { from: "orders", to: "plan" },
    { from: "orders", to: "credit" },
    { from: "plan", to: "line" },
    { from: "line", to: "gone" },
  ];
  let selected: string | null = null;
  let collapsed: ReadonlyArray<string | number> = [];
</script>

{#if hasSlot}
  <GraphCanvas
    {nodes}
    {links}
    id="id"
    label="name"
    source="from"
    target="to"
    title="Order"
    selected="plan"
    selectable
  >
    <b slot="node" let:node let:selected={isSelected}
      >{node.row.team}{isSelected ? "!" : ""}</b
    >
  </GraphCanvas>
{:else}
  <GraphCanvas
    {nodes}
    {links}
    id="id"
    label="name"
    group="team"
    source="from"
    target="to"
    title="Order"
    bind:selected
    bind:collapsed
    {...options}
    on:hover={(event) => onhover(event.detail)}
    on:select={(event) => onselect(event.detail)}
    on:toggle={(event) => ontoggle(event.detail)}
    on:transform={(event) => ontransform(event.detail)}
  />
{/if}
<span data-testid="selected">{selected ?? ""}</span>
<span data-testid="collapsed">{collapsed.join(" ")}</span>
