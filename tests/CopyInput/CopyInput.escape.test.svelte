<script lang="ts">
  import CopyInput from "carbon-components-svelte/CopyInput/CopyInput.svelte";

  export let onParentKeydown: (event: KeyboardEvent) => void = () => {};
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div on:keydown={onParentKeydown}>
  <CopyInput
    labelText="API token"
    type="password"
    revealMode="toggle"
    value="secret-token-123"
  />
  <input aria-label="Other control" />
</div>
