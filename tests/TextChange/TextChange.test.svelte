<script lang="ts">
  import TextChange from "carbon-components-svelte/TextChange/TextChange.svelte";

  export let showBefore = false;
  export let after = "The batch starts at 04:00.";
</script>

<button type="button" on:click={() => (showBefore = !showBefore)}>
  Before
</button>
<TextChange
  bind:showBefore
  tag="h2"
  before="The batch starts at 02:00."
  {after}
/>
