<script lang="ts">
  import InlineLoading from "carbon-components-svelte/InlineLoading/InlineLoading.svelte";
  import Loading from "carbon-components-svelte/Loading/Loading.svelte";
  import type { ComponentProps } from "svelte";

  export let kind: "overlay" | "bare" | "inline";
  export let show = true;
  export let transition: ComponentProps<Loading>["transition"] = undefined;
  export let onOutroEnd: () => void = () => {};
</script>

{#if show}
  {#if kind === "inline"}
    <InlineLoading
      {transition}
      description="Saving"
      data-testid="target"
      on:outroend={onOutroEnd}
    />
  {:else}
    <Loading
      {transition}
      withOverlay={kind === "overlay"}
      description="Saving"
      data-testid="target"
      on:outroend={onOutroEnd}
    />
  {/if}
{/if}
