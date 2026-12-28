<script lang="ts">
  import StageCompare from "carbon-components-svelte/viz/StageCompare/StageCompare.svelte";
  import type { ComponentProps } from "svelte";

  const run = (label: string, values: Record<string, number>) => ({
    id: label,
    label,
    stages: Object.entries(values).map(([id, value]) => ({
      id,
      label: id,
      value,
    })),
  });

  export let data = [
    run("Run 4", { Install: 47, Lint: 8, Test: 48 }),
    run("Run 5", { Install: 38, Test: 24 }),
  ];
  export let options: Partial<ComponentProps<StageCompare<string>>> = {};
  export let selected: string | undefined = undefined;
  export let onselect: (detail: unknown) => void = () => {};
</script>

<StageCompare
  {data}
  label="Build time"
  format={(n) => `${n} min`}
  bind:selected
  on:select={(e) => onselect(e.detail)}
  {...options}
/>
<output data-testid="selected">{selected ?? ""}</output>
