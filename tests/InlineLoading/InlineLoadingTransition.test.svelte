<svelte:options accessors />

<script lang="ts">
  import InlineLoading from "carbon-components-svelte/InlineLoading/InlineLoading.svelte";
  import type { ComponentProps } from "svelte";

  export let status: ComponentProps<InlineLoading>["status"] = "active";
  export let successDelay: number | undefined = undefined;
  export let delay = 0;
  export let description = "Working";
  export let onSuccess: () => void = () => {};
</script>

<InlineLoading
  {status}
  {successDelay}
  {delay}
  {description}
  on:success={onSuccess}
/>
