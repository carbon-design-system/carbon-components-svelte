<script lang="ts">
  import MergeView from "carbon-components-svelte/MergeView/MergeView.svelte";
  import type { ComponentProps } from "svelte";

  export let base: string;
  export let current: string;
  export let incoming: string;
  export let config: Partial<ComponentProps<MergeView>> = {};
  export let onChange: (detail: unknown) => void = () => {};

  let result = "";
  let openCount = 0;
</script>

<MergeView
  {base}
  current={{ text: current, name: "main" }}
  incoming={{ text: incoming, name: "Mei" }}
  fileName="app.yaml"
  {...config}
  bind:result
  bind:openCount
  on:change={({ detail }) => onChange(detail)}
/>

<pre data-testid="result" data-open={openCount}>{result}</pre>
