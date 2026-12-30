<script lang="ts">
  import ProgressIndicator from "carbon-components-svelte/ProgressIndicator/ProgressIndicator.svelte";
  import ProgressStep from "carbon-components-svelte/ProgressIndicator/ProgressStep.svelte";
  import type { ComponentProps } from "svelte";

  type Step = Partial<ComponentProps<ProgressStep>> & { id: string };

  export let currentIndex = 2;
  export let shownId: string | undefined = undefined;
  export let preventChangeOnClick = false;
  export let steps: Step[] = [
    { id: "build", complete: true },
    { id: "tests", complete: true },
    { id: "pods" },
    { id: "all" },
  ];
  export let onShow: (detail: { id: string; index: number }) => void = () => {};
  export let onChange: () => void = () => {};
</script>

<ProgressIndicator
  flush
  {preventChangeOnClick}
  bind:currentIndex
  bind:shownId
  on:show={({ detail }) => onShow(detail)}
  on:change={onChange}
>
  {#each steps as step (step.id)}
    <ProgressStep {...step} label={step.id} />
  {/each}
</ProgressIndicator>
<output>{currentIndex} {shownId}</output>
