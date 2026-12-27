<script lang="ts">
  import BreakdownTree from "carbon-components-svelte/viz/BreakdownTree/BreakdownTree.svelte";
  import type { ComponentProps } from "svelte";

  export let rows = [
    { service: "Log storage", region: "Frankfurt", team: "Fraud", value: 900 },
    { service: "Log storage", region: "Madrid", team: "Fraud", value: 90 },
    { service: "Servers", region: "Frankfurt", team: "Cards", value: 70 },
    { service: "Servers", region: "Madrid", team: "Fraud", value: 10 },
    { service: "Queues", region: "Madrid", team: "Cards", value: 20 },
    { service: "Email", region: "Madrid", team: "Cards", value: 10 },
  ];
  export let path: ComponentProps<BreakdownTree>["path"] = [];
  export let next: string | undefined = undefined;
  export let limit: number | undefined = undefined;
  export let loading = false;
  export let error = false;
  export let onchange: (detail: unknown) => void = () => {};
</script>

<BreakdownTree
  labelText="November"
  {rows}
  dimensions={[
    { key: "service", text: "Service" },
    { key: "region", text: "Region" },
    { key: "team", text: "Team" },
  ]}
  {limit}
  {loading}
  {error}
  bind:path
  bind:next
  on:change={(e) => onchange(e.detail)}
/>
