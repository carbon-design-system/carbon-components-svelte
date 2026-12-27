<svelte:options accessors />

<script lang="ts">
  import ImageLoader from "carbon-components-svelte/ImageLoader/ImageLoader.svelte";

  export let src = "";
  export let lazy = false;
  export let ratio: "16x9" | undefined = undefined;
  export let onload: (() => void) | undefined = undefined;
</script>

<ImageLoader {src} {lazy} {ratio} alt="Logo" on:load={() => onload?.()}>
  <svelte:fragment slot="loading">
    <span data-testid="loading-state"></span>
  </svelte:fragment>
  <svelte:fragment slot="error" let:retry>
    <button type="button" data-testid="error-state" on:click={retry}>
      Retry
    </button>
  </svelte:fragment>
</ImageLoader>
